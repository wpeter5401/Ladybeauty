import { useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
}

export default function SearchOverlay({ open, onClose, onSearch }: SearchOverlayProps) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const searchSuggestionsMutation = useMutation({
    mutationFn: async (searchQuery: string) => {
      const response = await apiRequest("POST", "/api/search/suggestions", { query: searchQuery });
      return response.json();
    },
    onSuccess: (data) => {
      setSuggestions(data.suggestions || []);
    },
    onError: () => {
      setSuggestions([]);
    },
  });

  // Get suggestions when query changes
  useEffect(() => {
    if (query.length > 2) {
      const timeoutId = setTimeout(() => {
        searchSuggestionsMutation.mutate(query);
      }, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setSuggestions([]);
    }
  }, [query]);

  const handleSearch = (searchQuery: string = query) => {
    if (!searchQuery.trim()) return;
    
    onSearch(searchQuery.trim());
    onClose();
    setQuery("");
    setSuggestions([]);
    toast({ title: "Searching products...", description: `Looking for "${searchQuery}"` });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
    if (e.key === "Escape") {
      onClose();
    }
  };

  const popularSearches = [
    "romantic lace sets",
    "black push-up bra",
    "silk chemise",
    "bridal lingerie",
    "everyday comfort",
    "plus size"
  ];

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-background p-6 max-w-2xl mx-auto mt-20 rounded-xl luxury-shadow-lg animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6">
          {/* Search Input */}
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
              <Input
                type="text"
                placeholder="Search lingerie, brands, styles..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="pl-10 py-4 text-lg border-2 border-primary/30 rounded-xl focus:ring-2 focus:ring-secondary focus:border-secondary"
                autoFocus
              />
            </div>
            <Button 
              className="btn-secondary px-8 py-4 text-lg"
              onClick={() => handleSearch()}
              disabled={!query.trim()}
            >
              Search
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-6 w-6" />
            </Button>
          </div>

          {/* AI-powered suggestions */}
          {suggestions.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium text-foreground mb-3">Mrs.L suggests:</h4>
                <div className="space-y-2">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSearch(suggestion)}
                      className="block w-full text-left p-2 rounded-lg hover:bg-muted transition-colors text-sm"
                    >
                      <Search className="inline h-3 w-3 mr-2 text-muted-foreground" />
                      {suggestion}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Popular searches */}
          <div>
            <h4 className="font-medium text-foreground mb-3">Popular searches:</h4>
            <div className="flex flex-wrap gap-2">
              {popularSearches.map((search, index) => (
                <Badge
                  key={index}
                  variant="outline"
                  className="cursor-pointer hover:bg-primary/20 transition-colors"
                  onClick={() => handleSearch(search)}
                >
                  {search}
                </Badge>
              ))}
            </div>
          </div>

          {/* Help text */}
          <div className="text-sm text-muted-foreground text-center">
            Try searching for specific items, moods, or ask Mrs.L for personalized recommendations!
          </div>
        </div>
      </div>
    </div>
  );
}
