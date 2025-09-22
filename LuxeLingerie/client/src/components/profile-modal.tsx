import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { LogOut, User, Phone, Crown, Mail, Settings, Heart, ShoppingBag, Edit, Save, X, Bell } from "lucide-react";

interface Profile {
  id: string;
  username: string | null;
  phone: string | null;
  allow_marketing_updates: boolean;
  email: string;
  isAdmin?: boolean;
}

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

type AuthMode = "login" | "signup";
type ProfileMode = "profile" | "settings";

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const { toast } = useToast();
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [profileMode, setProfileMode] = useState<ProfileMode>("profile");
  // Auth form
  const [loginId, setLoginId] = useState(""); // can be email or username
  const [email, setEmail] = useState(""); // Add missing email state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // Profile form
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [allowMarketing, setAllowMarketing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [allowWhatsappUpdates, setAllowWhatsappUpdates] = useState(false);
  const [changePasswordMode, setChangePasswordMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  // Helper for phone input
  const [phoneSuffix, setPhoneSuffix] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileTimeout, setProfileTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (open) {
      setProfileLoading(true);
      if (profileTimeout) clearTimeout(profileTimeout);
      const timeout = setTimeout(() => {
        setProfileLoading(false);
        setProfileError('Profile fetch timed out. Please try again.');
      }, 10000); // 10 seconds
      setProfileTimeout(timeout);
      (async () => {
        try {
          await fetchProfile();
        } catch (e) {
          setUser(null);
          setProfileError(e instanceof Error ? e.message : String(e));
          console.error('ProfileModal fetchProfile error:', e);
        } finally {
          setProfileLoading(false);
          clearTimeout(timeout);
        }
      })();
    } else {
      setProfileLoading(false);
      if (profileTimeout) clearTimeout(profileTimeout);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    setPhoneSuffix(getPhoneSuffix(phone));
  }, [phone]);

  const fetchProfile = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        console.error('Session error:', sessionError);
        setUser(null);
        return;
      }
      
      if (!session) {
        console.log('No active session');
        setUser(null);
        return;
      }
      
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error('Auth error:', authError);
        setUser(null);
        return;
      }
      if (!authUser) {
        setUser(null);
        return;
      }
      
      console.log('Fetching profile for user:', authUser.id);
      
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authUser.id);
        
      if (error) {
        console.error('Profile fetch error:', error);
        setProfileError(error.message);
        // Set user with basic info from auth
        setUser({ id: authUser.id, username: null, phone: null, allow_marketing_updates: false, email: authUser.email || "" });
        return;
      }
      
      if (data && data.length > 0) {
        const profileData = data[0];
        setUser({ ...profileData, email: authUser.email || "" });
        setUsername(profileData.username || "");
        setPhone(profileData.phone || "");
        setAllowWhatsappUpdates(profileData.allow_marketing_updates);
        setProfileError(null);
        // console.log('ProfileModal: user after fetch', { ...profileData, email: authUser.email || "" });
      } else {
        // No profile exists, create one
        console.log('No profile found, creating new profile');
        const { data: newProfile, error: createError } = await supabase
          .from('user_profiles')
          .insert({
            id: authUser.id,
            username: null,
            phone: null,
            allow_marketing_updates: false,
          })
          .select()
          .single();
          
        if (createError) {
          console.error('Profile creation error:', createError);
          setProfileError(createError.message);
        } else {
          setUser({ ...newProfile, email: authUser.email || "" });
          setUsername(newProfile.username || "");
          setPhone(newProfile.phone || "");
          setAllowWhatsappUpdates(newProfile.allow_marketing_updates);
          setProfileError(null);
          // console.log('ProfileModal: user after create', { ...newProfile, email: authUser.email || "" });
        }
      }
      // Refresh wishlist and cart hooks if needed
      if ((window as any)?.ladyBeautyHooksRefresh) (window as any).ladyBeautyHooksRefresh();
    } catch (error) {
      console.error('Profile fetch error:', error);
      setProfileError('Failed to fetch profile');
    }
  };

  const fetchOrderHistory = async () => {
    setOrdersLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false });
    setOrderHistory(data || []);
    setOrdersLoading(false);
  };

  const handleResendVerification = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });
      
      if (error) {
        console.error('Resend verification error:', error);
        toast({ title: "Failed to resend", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Verification email sent!", description: "Please check your email and click the verification link.", variant: "default" });
      }
    } catch (error) {
      console.error('Resend verification error:', error);
      toast({ title: "Failed to resend", description: "An unexpected error occurred", variant: "destructive" });
    }
    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      console.log('Attempting login with email:', loginId);
      
      // Ensure loginId is an email
      if (!loginId.includes('@')) {
        toast({ title: "Invalid email", description: "Please enter a valid email address.", variant: "destructive" });
        setLoading(false);
        return;
      }
      
      const { data, error } = await supabase.auth.signInWithPassword({ 
        email: loginId, 
        password 
      });
      
      if (error) {
        console.error('Login error:', error);
        
        // Handle specific error cases
        if (error.message.includes('Email not confirmed')) {
          toast({ 
            title: "Email not verified", 
            description: "Please check your email and click the verification link before signing in.", 
            variant: "destructive" 
          });
        } else {
          toast({ title: "Login failed", description: error.message, variant: "destructive" });
        }
      } else {
        console.log('Login successful');
        
        // Check if email is confirmed
        if (data.user && !data.user.email_confirmed_at) {
          toast({ 
            title: "Email verification required", 
            description: "Please verify your email address before signing in.", 
            variant: "destructive" 
          });
          setLoading(false);
          return;
        }
        
        await fetchProfile();
        toast({ title: "Welcome!", description: "Logged in successfully." });
        onClose();
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({ title: "Login failed", description: "An unexpected error occurred", variant: "destructive" });
    }
    
    setLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Passwords don't match", description: "Please check your passwords.", variant: "destructive" });
      return;
    }
    if (!isValidPhone(phoneSuffix)) {
      toast({ title: "Invalid WhatsApp number", description: "Enter a valid Kenyan WhatsApp number (7XXXXXXXX)", variant: "destructive" });
      return;
    }
    setLoading(true);
    
    try {
      console.log('Starting signup process for:', email);
      
      // Step 1: Create user in Supabase Auth
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            username: username,
            phone: '+254' + phoneSuffix,
            allow_marketing_updates: allowWhatsappUpdates
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });
      
      if (error) {
        console.error('Auth signup error:', error);
        toast({ title: "Signup failed", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }
      
      if (!data.user?.id) {
        console.error('No user ID returned from signup');
        toast({ title: "Signup failed", description: "No user ID returned", variant: "destructive" });
        setLoading(false);
        return;
      }
      
      console.log('User created with ID:', data.user.id);
      
      // Check if email confirmation is required
      if (data.user && !data.user.email_confirmed_at) {
        console.log('Email confirmation required');
        toast({ 
          title: "Account created successfully!", 
          description: "Please check your email and click the verification link to activate your account. You can then sign in.", 
          variant: "default" 
        });
        setLoading(false);
        onClose();
        return;
      }
      
      // Step 2: Try to create profile with retry mechanism (only if email is confirmed)
      let profileCreated = false;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (!profileCreated && retryCount < maxRetries) {
        try {
          console.log(`Attempting to create profile (attempt ${retryCount + 1})`);
          
          const { data: profileData, error: profileError } = await supabase
            .from('user_profiles')
            .insert({
              id: data.user.id,
              username,
              phone: '+254' + phoneSuffix,
              allow_marketing_updates: allowWhatsappUpdates,
            })
            .select()
            .single();
          
          if (profileError) {
            console.error(`Profile creation error (attempt ${retryCount + 1}):`, profileError);
            
            // If it's an RLS error, try a different approach
            if (profileError.code === '42501') {
              console.log('RLS error detected, trying server-side approach...');
              
              try {
                // Try server-side profile creation
                const response = await fetch('/api/profile/create', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    userId: data.user.id,
                    username,
                    phone: '+254' + phoneSuffix,
                    allowMarketingUpdates: allowWhatsappUpdates,
                  }),
                });
                
                if (response.ok) {
                  const profileData = await response.json();
                  console.log('Profile created via server-side route:', profileData);
                  profileCreated = true;
                  break;
                } else {
                  const errorData = await response.json();
                  console.error('Server-side profile creation failed:', errorData);
                }
              } catch (serverError) {
                console.error('Server-side profile creation error:', serverError);
              }
              
              // Wait a bit and try again (session might need time to establish)
              await new Promise(resolve => setTimeout(resolve, 1000));
              retryCount++;
              continue;
            }
            
            toast({ title: "Profile creation failed", description: profileError.message, variant: "destructive" });
            setLoading(false);
            return;
          }
          
          console.log('Profile created successfully:', profileData);
          profileCreated = true;
          
        } catch (error) {
          console.error(`Profile creation attempt ${retryCount + 1} failed:`, error);
          retryCount++;
          
          if (retryCount >= maxRetries) {
            console.error('Max retries reached for profile creation');
            toast({ 
              title: "Account created but profile setup incomplete", 
              description: "Your account was created but there was an issue setting up your profile. Please contact support.", 
              variant: "destructive" 
            });
            setLoading(false);
            return;
          }
          
          // Wait before retrying
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      if (profileCreated) {
        toast({ 
          title: "Account created successfully!", 
          description: "Your account has been created and you can now sign in.", 
          variant: "default" 
        });
        setLoading(false);
        await fetchProfile();
      }
      
    } catch (error) {
      console.error('Signup error:', error);
      toast({ title: "Signup failed", description: "An unexpected error occurred", variant: "destructive" });
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setLoading(false);
    onClose();
  };

  const handleUpdateProfile = async () => {
    setLoading(true);
    if (!user) return;
    if (!isValidPhone(phoneSuffix)) {
      toast({ title: "Invalid WhatsApp number", description: "Enter a valid Kenyan WhatsApp number (7XXXXXXXX)", variant: "destructive" });
      setLoading(false);
      return;
    }
    try {
    await supabase.from('user_profiles').upsert({
      id: user.id,
      username,
        phone: '+254' + phoneSuffix,
      allow_marketing_updates: allowWhatsappUpdates,
    });
    toast({ title: "Profile updated!" });
    setIsEditing(false);
    setLoading(false);
    fetchProfile();
      setProfileSuccess("Profile updated successfully.");
      setProfileError(null);
    } catch (err: any) {
      setProfileError(err.message || "Failed to update profile.");
      setProfileSuccess(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast({ title: "Password change failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Password changed!" });
      setChangePasswordMode(false);
      setNewPassword("");
    }
    setLoading(false);
  };

  const handleCreateProfile = async () => {
    setLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) {
        toast({ title: "Error", description: "No authenticated user found", variant: "destructive" });
        setLoading(false);
        return;
      }
      
      console.log('Creating profile for existing user:', authUser.id);
      
      const { data: profileData, error: profileError } = await supabase.from('user_profiles').insert({
        id: authUser.id,
        username: username || null,
        phone: '+254' + phoneSuffix,
        allow_marketing_updates: allowWhatsappUpdates,
      }).select().single();
      
      if (profileError) {
        console.error('Profile creation error:', profileError);
        toast({ title: "Profile creation failed", description: profileError.message, variant: "destructive" });
        setLoading(false);
        return;
      }
      
      console.log('Profile created successfully:', profileData);
      toast({ title: "Profile created!", description: "Your profile has been created successfully." });
      setLoading(false);
      await fetchProfile();
    } catch (error) {
      console.error('Profile creation error:', error);
      toast({ title: "Profile creation failed", description: "An unexpected error occurred", variant: "destructive" });
      setLoading(false);
    }
  };

  // Helper for phone input
  const getPhoneSuffix = (full: string) => {
    if (full.startsWith('+254')) return full.slice(4);
    if (full.startsWith('254')) return full.slice(3);
    if (full.startsWith('07')) return full.slice(1);
    if (full.startsWith('7')) return full;
    return '';
  };
  const isValidPhone = (suffix: string) => /^7\d{8}$/.test(suffix);

  // Always show a UI: loading, error, or main content
  if (profileLoading) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Loading Profile</DialogTitle>
            <DialogDescription>Loading your profile, please wait...</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            <span className="ml-4 text-muted-foreground">Loading your profile...</span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  if (profileError) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Profile Error</DialogTitle>
            <DialogDescription>{profileError}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6">
            <Button onClick={() => { setProfileError(null); setProfileLoading(true); fetchProfile(); }}>Retry</Button>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (user && (!user.username || !isValidPhone(getPhoneSuffix(user.phone || '')))) {
    // Show complete profile form if required fields are missing
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Profile</DialogTitle>
            <DialogDescription>
              Please provide your username and WhatsApp number to complete your profile.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleUpdateProfile(); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Username</label>
                <Input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Choose a username"
                required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
              <div className="flex items-center">
                <span className="px-2 py-2 bg-muted rounded-l select-none">+254</span>
                <Input
                  type="tel"
                  value={phoneSuffix}
                  onChange={e => setPhoneSuffix(e.target.value.replace(/[^0-9]/g, '').slice(0,9))}
                  placeholder="7XXXXXXXX"
                  required
                  className="rounded-l-none"
                />
              </div>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                id="whatsapp-updates-complete"
                  checked={allowWhatsappUpdates}
                  onChange={e => setAllowWhatsappUpdates(e.target.checked)}
                />
              <label htmlFor="whatsapp-updates-complete" className="text-sm">
                  Allow WhatsApp updates
                </label>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Saving..." : "Save Profile"}
            </Button>
            <Button onClick={handleLogout} variant="outline" className="w-full mt-2">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
              </Button>
            </form>
        </DialogContent>
      </Dialog>
    );
  }

  if (user && user.username && user.phone) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>My Profile</DialogTitle>
            <DialogDescription>View and edit your profile details</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                <User className="h-6 w-6 text-secondary-foreground" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{username || user.email}</h3>
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{user.email}</span>
                </div>
                <div className="flex items-center space-x-2 mt-1">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{user.phone}</span>
                </div>
                {allowWhatsappUpdates && (
                  <div className="flex items-center space-x-1 mt-1">
                    <Bell className="h-4 w-4 text-green-500" />
                    <span className="text-sm text-green-600 font-medium">WhatsApp Updates Enabled</span>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-3">
              <Button onClick={() => setProfileMode("settings")}
                variant="outline" className="w-full">
                <Settings className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
              <Button onClick={() => setChangePasswordMode(true)}
                variant="outline" className="w-full">
                <Edit className="h-4 w-4 mr-2" />
                Change Password
              </Button>
              <Button onClick={() => { window.location.href = '/wishlist'; }}
                variant="outline" className="w-full">
                <Heart className="h-4 w-4 mr-2" />
                View Wishlist
              </Button>
              <Button onClick={handleLogout} variant="outline" className="w-full" disabled={loading}>
                <LogOut className="h-4 w-4 mr-2" />
                {loading ? "Logging out..." : "Logout"}
              </Button>
              <Button onClick={onClose} variant="ghost" className="w-full">
                Close
              </Button>
            </div>
            {profileMode === "settings" && (
              <form onSubmit={e => { e.preventDefault(); handleUpdateProfile(); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
                  <div className="flex items-center">
                    <span className="px-2 py-2 bg-muted rounded-l select-none">+254</span>
                    <Input
                      type="tel"
                      value={phoneSuffix}
                      onChange={e => setPhoneSuffix(e.target.value.replace(/[^0-9]/g, '').slice(0,9))}
                      placeholder="7XXXXXXXX"
                      required
                      className="rounded-l-none"
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="whatsapp-updates"
                    checked={allowWhatsappUpdates}
                    onChange={e => setAllowWhatsappUpdates(e.target.checked)}
                  />
                  <label htmlFor="whatsapp-updates" className="text-sm">
                    Allow WhatsApp updates
                  </label>
                </div>
                <div className="flex space-x-2">
                  <Button type="submit" disabled={loading}>
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button variant="outline" onClick={() => setProfileMode("profile")}>Cancel</Button>
                </div>
              </form>
            )}
            {changePasswordMode && (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">New Password</label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                </div>
                <div className="flex space-x-2">
                  <Button type="submit" disabled={loading}>
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? "Saving..." : "Change Password"}
                  </Button>
                  <Button variant="outline" onClick={() => setChangePasswordMode(false)}>Cancel</Button>
                </div>
              </form>
            )}
            <div className="mt-8">
              <h4 className="font-semibold mb-2 flex items-center"><ShoppingBag className="h-4 w-4 mr-2" />Order History</h4>
              {ordersLoading ? (
                <div>Loading...</div>
              ) : orderHistory.length === 0 ? (
                <div className="text-muted-foreground">No orders yet.</div>
              ) : (
                <ul className="space-y-2">
                  {orderHistory.map(order => (
                    <li key={order.id} className="border rounded p-2 flex flex-col">
                      <span className="font-medium">Order #{order.id}</span>
                      <span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</span>
                      <span className="text-xs">Total: KSh {order.total.toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {profileError && <div className="text-red-600 text-sm">{profileError}</div>}
            {profileSuccess && <div className="text-green-600 text-sm">{profileSuccess}</div>}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (user) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md relative">
          <button
            className="absolute top-4 right-4 z-10 text-muted-foreground hover:text-foreground"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
          <DialogHeader>
            <DialogTitle>Profile</DialogTitle>
            <DialogDescription>
              Manage your account settings and preferences
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                <User className="h-6 w-6 text-secondary-foreground" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{username || user.email}</h3>
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{user.email}</span>
                </div>
                <div className="flex items-center space-x-2 mt-1">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{'+254' + phoneSuffix || "No WhatsApp"}</span>
                </div>
                {allowWhatsappUpdates && (
                  <div className="flex items-center space-x-1 mt-1">
                    <Bell className="h-4 w-4 text-green-500" />
                    <span className="text-sm text-green-600 font-medium">WhatsApp Updates Enabled</span>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-3">
              <Button onClick={() => setProfileMode("settings")}
                variant="outline" className="w-full">
                <Settings className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
              <Button onClick={() => setChangePasswordMode(true)}
                variant="outline" className="w-full">
                <Edit className="h-4 w-4 mr-2" />
                Change Password
              </Button>
              <Button onClick={() => { window.location.href = '/wishlist'; }}
                variant="outline" className="w-full">
                <Heart className="h-4 w-4 mr-2" />
                View Wishlist
              </Button>
              <Button onClick={handleLogout} variant="outline" className="w-full" disabled={loading}>
                <LogOut className="h-4 w-4 mr-2" />
                {loading ? "Logging out..." : "Logout"}
              </Button>
              <Button onClick={onClose} variant="ghost" className="w-full">
                Close
              </Button>
            </div>
            {profileMode === "settings" && (
              <form onSubmit={e => { e.preventDefault(); handleUpdateProfile(); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
                  <div className="flex items-center">
                    <span className="px-2 py-2 bg-muted rounded-l select-none">+254</span>
                  <Input
                    type="tel"
                      value={phoneSuffix}
                      onChange={e => setPhoneSuffix(e.target.value.replace(/[^0-9]/g, '').slice(0,9))}
                      placeholder="7XXXXXXXX"
                    required
                      className="rounded-l-none"
                  />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="whatsapp-updates"
                    checked={allowWhatsappUpdates}
                    onChange={e => setAllowWhatsappUpdates(e.target.checked)}
                  />
                  <label htmlFor="whatsapp-updates" className="text-sm">
                    Allow WhatsApp updates
                  </label>
                </div>
                <div className="flex space-x-2">
                  <Button type="submit" disabled={loading}>
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button variant="outline" onClick={() => setProfileMode("profile")}>Cancel</Button>
                </div>
              </form>
            )}
            {changePasswordMode && (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">New Password</label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                </div>
                <div className="flex space-x-2">
                  <Button type="submit" disabled={loading}>
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? "Saving..." : "Change Password"}
                  </Button>
                  <Button variant="outline" onClick={() => setChangePasswordMode(false)}>Cancel</Button>
                </div>
              </form>
            )}
            <div className="mt-8">
              <h4 className="font-semibold mb-2 flex items-center"><ShoppingBag className="h-4 w-4 mr-2" />Order History</h4>
              {ordersLoading ? (
                <div>Loading...</div>
              ) : orderHistory.length === 0 ? (
                <div className="text-muted-foreground">No orders yet.</div>
              ) : (
                <ul className="space-y-2">
                  {orderHistory.map(order => (
                    <li key={order.id} className="border rounded p-2 flex flex-col">
                      <span className="font-medium">Order #{order.id}</span>
                      <span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</span>
                      <span className="text-xs">Total: KSh {order.total.toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {profileError && <div className="text-red-600 text-sm">{profileError}</div>}
            {profileSuccess && <div className="text-green-600 text-sm">{profileSuccess}</div>}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Not logged in: show auth modal
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sign In / Sign Up</DialogTitle>
          <DialogDescription>
            Create an account or sign in to access your profile
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          <div className="flex space-x-1 bg-muted p-1 rounded-lg">
            <Button
              variant={authMode === "login" ? "default" : "ghost"}
              size="sm"
              onClick={() => setAuthMode("login")}
              className="flex-1"
            >
              Login
            </Button>
            <Button
              variant={authMode === "signup" ? "default" : "ghost"}
              size="sm"
              onClick={() => setAuthMode("signup")}
              className="flex-1"
            >
              Sign Up
            </Button>
          </div>
          {authMode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Email Address</label>
                <Input
                  type="email"
                  value={loginId}
                  onChange={e => setLoginId(e.target.value)}
                  placeholder="Enter your email address"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          )}
          {authMode === "signup" && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="flex items-start space-x-2">
                  <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center mt-0.5">
                    <span className="text-white text-xs">ℹ</span>
                  </div>
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">Email Verification Required</p>
                    <p className="text-blue-600 mt-1">After creating your account, you'll receive a verification email. Please check your inbox and click the verification link to activate your account.</p>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Username</label>
                <Input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
                <div className="flex items-center">
                  <span className="px-2 py-2 bg-muted rounded-l select-none">+254</span>
                <Input
                  type="tel"
                    value={phoneSuffix}
                    onChange={e => setPhoneSuffix(e.target.value.replace(/[^0-9]/g, '').slice(0,9))}
                    placeholder="7XXXXXXXX"
                  required
                    className="rounded-l-none"
                />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Create a password"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Confirm Password</label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="whatsapp-updates-signup"
                  checked={allowWhatsappUpdates}
                  onChange={e => setAllowWhatsappUpdates(e.target.checked)}
                />
                <label htmlFor="whatsapp-updates-signup" className="text-sm">
                  Allow WhatsApp updates
                </label>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </form>
          )}
          <Button onClick={onClose} variant="ghost" className="w-full">
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
} 