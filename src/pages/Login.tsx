import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { 
  Mail, 
  Lock, 
  Phone,
  User,
  Shield,
  Building,
  Users,
  Zap,
  Eye,
  EyeOff
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { useStore } from '../store/useStore';
import { DEFAULT_CITIZEN_CATEGORIES, getDepartmentForCategoryId } from '../utils/departmentMapping';

const Login = () => {
  type UserType = 'citizen' | 'official' | 'admin';
  type ActiveTab = 'login' | 'register';
  
  const [activeTab, setActiveTab] = useState<ActiveTab>('login');
  const [userType, setUserType] = useState<UserType>('citizen');
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    phone: '',
    name: '',
    confirmPassword: '',
    ward: '',
    city: '',
    state: '',
    pincode: '',
    department: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validation rules
  const validateField = (name: string, value: string) => {
    let error = '';
    
    switch (name) {
      case 'name':
        if (!value.trim()) error = 'Name is required';
        else if (value.trim().length < 2) error = 'Name must be at least 2 characters';
        break;
      case 'email':
        if (!value) error = 'Email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = 'Please enter a valid email';
        }
        break;
      case 'phone':
        if (!value) error = 'Phone number is required';
        else if (!/^[6-9]\d{9}$/.test(value.replace(/\D/g, ''))) {
          error = 'Please enter a valid 10-digit Indian phone number';
        }
        break;
      case 'password':
        if (!value) error = 'Password is required';
        else if (value.length < 6) error = 'Password must be at least 6 characters';
        break;
      case 'confirmPassword':
        if (value !== formData.password) error = 'Passwords do not match';
        break;
      case 'ward':
        if (userType === 'citizen') {
          if (!value.trim()) error = 'Ward is required';
        }
        break;
      case 'city':
        if (userType === 'citizen') {
          if (!value.trim()) error = 'City is required';
        }
        break;
      case 'state':
        if (userType === 'citizen') {
          if (!value.trim()) error = 'State is required';
        }
        break;
      case 'pincode':
        if (userType === 'citizen') {
          if (!value) error = 'Pincode is required';
          else if (!/^\d{6}$/.test(value)) error = 'Pincode must be 6 digits';
        }
        break;
      case 'department':
        if (userType === 'official' && !value.trim()) {
          error = 'Department is required for staff';
        }
        break;
    }
    
    return error;
  };

  const { login, register, isLoading } = useStore();
  const navigate = useNavigate();

  const userTypes = [
    { 
      id: 'citizen' as UserType, 
      name: 'Citizen', 
      icon: User, 
      description: 'Report issues and engage with community',
      color: 'from-blue-500 to-cyan-500'
    },
    { 
      id: 'official' as UserType, 
      name: 'Municipal Staff', 
      icon: Building, 
      description: 'Manage and resolve civic issues',
      color: 'from-green-500 to-emerald-500'
    },
    { 
      id: 'admin' as UserType, 
      name: 'Department Head', 
      icon: Shield, 
      description: 'Oversee department operations',
      color: 'from-purple-500 to-pink-500'
    }
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Validate the field that changed
    if (name in formData) {
      const error = validateField(name, value);
      setErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    // Validate all fields
    Object.entries(formData).forEach(([key, value]) => {
      if (userType !== 'citizen' && ['ward','city','state','pincode'].includes(key)) return; // Skip address for non-citizen
      if (key === 'department' && userType !== 'official') return; // Department only for staff
      
      const error = validateField(key, value);
      if (error) {
        newErrors[key] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (activeTab === 'login') {
      const loginErrors = {
        email: validateField('email', formData.email),
        password: validateField('password', formData.password)
      };

      const hasLoginErrors = Object.values(loginErrors).some(error => error);
      setErrors(loginErrors);

      if (hasLoginErrors) return;

      try {
        await login(formData.email, formData.password);
        toast.success('Signed in successfully');
        navigate('/dashboard');
      } catch (error) {
        setErrors(prev => ({
          ...prev,
          form: 'Invalid email or password'
        }));
        toast.error('Invalid email or password');
      }
      return;
    }

    // For registration
    if (!validateForm()) {
      return; // Don't proceed if validation fails
    }

    try {
      // Map UI selection to backend role values
      const roleMap: Record<string, 'citizen' | 'municipal_staff' | 'department_head'> = {
        citizen: 'citizen',
        official: 'municipal_staff',
        admin: 'department_head',
      };
      const role = roleMap[userType];
      
      if (!role) {
        throw new Error('Invalid user type selected');
      }

      // Define the base registration data type
      const registrationData: {
        name: string;
        email: string;
        phone: string;
        password: string;
        ward: string;
        city: string;
        state: string;
        pincode: string;
        role: 'citizen' | 'municipal_staff' | 'department_head';
        department?: string;
      } = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.replace(/\D/g, ''), // Remove non-digit characters
        password: formData.password,
        ward: formData.ward.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        role,
      };

      // Only add department if role is municipal_staff (not citizen or department_head)
      if (role === 'municipal_staff') {
        if (!formData.department) {
          throw new Error('Please select a department category');
        }
        // formData.department holds the category id (e.g., 'waste')
        const mappedDept = getDepartmentForCategoryId(formData.department);
        if (!mappedDept) {
          throw new Error('Invalid department category selection');
        }
        registrationData.department = mappedDept;
      }

      console.log('Registering with data:', registrationData);
      await register(registrationData);

      toast.success('Registration successful! Please check your email for verification.');
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Registration error:', err);

      // Extract error message from response
      let errorMessage = 'Registration failed. Please try again.';

      if (err?.message) {
        errorMessage = err.message;
      } else if (err?.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err?.response?.data?.errors) {
        const errors = err.response.data.errors;
        errorMessage = errors.map((e: any) => e.msg || e.message).join(', ');
      }

      toast.error(errorMessage);
    }
  };

  return (
<div className="min-h-screen pt-24 px-6 flex items-center justify-center">
      <div className="container mx-auto max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Hero Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div>
              <motion.h1 
                className="text-5xl lg:text-6xl font-bold mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  JOIN THE CIVIC
                </span>
                <br />
                <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                  REVOLUTION
                </span>
              </motion.h1>
              
              <motion.p 
                className="text-xl text-gray-300 leading-relaxed"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                Be part of India's smartest civic engagement platform. Report issues, 
                collaborate with communities, and build a better tomorrow together.
              </motion.p>
            </div>

            {/* Features */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="space-y-6"
            >
              {[
                {
                  icon: Zap,
                  title: 'AI-Powered Solutions',
                  description: 'Smart issue classification and automated routing'
                },
                {
                  icon: Users,
                  title: 'Community Engagement',
                  description: 'Connect with neighbors and local authorities'
                },
                {
                  icon: Shield,
                  title: 'Transparent Governance',
                  description: 'Real-time tracking and public accountability'
                }
              ].map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                    className="flex items-center space-x-4"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white mb-1">{feature.title}</h3>
                      <p className="text-gray-400 text-sm">{feature.description}</p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className="grid grid-cols-3 gap-6 pt-8"
            >
              {[
                { number: '50K+', label: 'Issues Resolved' },
                { number: '25K+', label: 'Active Citizens' },
                { number: '100+', label: 'Smart Cities' }
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                    {stat.number}
                  </div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right Side - Login/Register Form */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <GlassCard neonBorder className="p-8">
              {/* Tab Navigation */}
              <div className="flex space-x-1 bg-white/5 p-1 rounded-xl mb-8">
                {[
                  { id: 'login', label: 'Login' },
                  { id: 'register', label: 'Register' }
                ].map((tab) => (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab.id as ActiveTab)}
                    className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </motion.button>
                ))}
              </div>

              {/* User Type Selection (for register) */}
              {activeTab === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mb-6"
                >
                  <label className="block text-sm font-medium text-gray-300 mb-3">
                    Select Account Type
                  </label>
                  <div className="grid grid-cols-1 gap-3">
                    {userTypes.map((type) => {
                      const Icon = type.icon;
                      return (
                        <motion.div
                          key={type.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setUserType(type.id as UserType)}
                          className={`p-4 rounded-xl border cursor-pointer transition-all ${
                            userType === type.id
                              ? 'border-blue-500 bg-blue-500/10'
                              : 'border-white/20 bg-white/5 hover:border-white/30'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${type.color} flex items-center justify-center`}>
                              <Icon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <div className="font-medium text-white">{type.name}</div>
                              <div className="text-sm text-gray-400">{type.description}</div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* Form */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                {activeTab === 'register' && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        onBlur={(e) => {
                          const error = validateField('name', e.target.value);
                          setErrors(prev => ({
                            ...prev,
                            name: error
                          }));
                        }}
                        className={`w-full bg-white/10 border ${errors.name ? 'border-red-500' : 'border-white/20'} rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                        placeholder="Enter your full name"
                        required
                      />
                      {errors.name && (
                        <p className="mt-1 text-sm text-red-400">{errors.name}</p>
                      )}
                    </div>
                  </motion.div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      onBlur={(e) => {
                        const error = validateField('email', e.target.value);
                        setErrors(prev => ({
                          ...prev,
                          email: error
                        }));
                      }}
                      className={`w-full bg-white/10 border ${errors.email ? 'border-red-500' : 'border-white/20'} rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                      placeholder="Enter your email"
                      required
                    />
                    {errors.email && (
                      <p className="mt-1 text-sm text-red-400">{errors.email}</p>
                    )}
                  </div>
                </div>

                {activeTab === 'register' && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        onBlur={(e) => {
                          const error = validateField('phone', e.target.value);
                          setErrors(prev => ({
                            ...prev,
                            phone: error
                          }));
                        }}
                        className={`w-full bg-white/10 border ${errors.phone ? 'border-red-500' : 'border-white/20'} rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                        placeholder="9876543210"
                        required
                      />
                      {errors.phone && (
                        <p className="mt-1 text-sm text-red-400">{errors.phone}</p>
                      )}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'register' && userType === 'citizen' ? (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Ward</label>
                      <div>
                        <input
                          type="text"
                          name="ward"
                          value={formData.ward}
                          onChange={handleInputChange}
                          onBlur={(e) => {
                            const error = validateField('ward', e.target.value);
                            setErrors(prev => ({
                              ...prev,
                              ward: error
                            }));
                          }}
                          className={`w-full bg-white/10 border ${errors.ward ? 'border-red-500' : 'border-white/20'} rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                          placeholder="Ward Number/Name"
                          required
                        />
                        {errors.ward && (
                          <p className="mt-1 text-sm text-red-400">{errors.ward}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">City</label>
                      <div>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          onBlur={(e) => {
                            const error = validateField('city', e.target.value);
                            setErrors(prev => ({
                              ...prev,
                              city: error
                            }));
                          }}
                          className={`w-full bg-white/10 border ${errors.city ? 'border-red-500' : 'border-white/20'} rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                          placeholder="City"
                          required
                        />
                        {errors.city && (
                          <p className="mt-1 text-sm text-red-400">{errors.city}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">State</label>
                      <div>
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          onBlur={(e) => {
                            const error = validateField('state', e.target.value);
                            setErrors(prev => ({
                              ...prev,
                              state: error
                            }));
                          }}
                          className={`w-full bg-white/10 border ${errors.state ? 'border-red-500' : 'border-white/20'} rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                          placeholder="State"
                          required
                        />
                        {errors.state && (
                          <p className="mt-1 text-sm text-red-400">{errors.state}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Pincode</label>
                      <div>
                        <input
                          type="text"
                          name="pincode"
                          value={formData.pincode}
                          onChange={handleInputChange}
                          onBlur={(e) => {
                            const error = validateField('pincode', e.target.value);
                            setErrors(prev => ({
                              ...prev,
                              pincode: error
                            }));
                          }}
                          maxLength={6}
                          className={`w-full bg-white/10 border ${errors.pincode ? 'border-red-500' : 'border-white/20'} rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                          placeholder="6-digit Pincode"
                          required
                        />
                        {errors.pincode && (
                          <p className="mt-1 text-sm text-red-400">{errors.pincode}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}

                {activeTab === 'register' && userType === 'official' && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Department (select issue category)</label>
                    <div>
                      <select
                        name="department"
                        value={formData.department}
                        onChange={handleInputChange}
                        onBlur={(e) => {
                          const error = validateField('department', e.target.value);
                          setErrors(prev => ({
                            ...prev,
                            department: error
                          }));
                        }}
                        className={`w-full bg-white/10 border ${errors.department ? 'border-red-500' : 'border-white/20'} rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                        required={userType === 'official' || userType === 'admin'}
                      >
                        <option value="" className="bg-gray-800 text-gray-300">Select Category</option>
                        {DEFAULT_CITIZEN_CATEGORIES.map(cat => (
                          <option key={cat.id} value={cat.id} className="bg-gray-800 text-white">
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      {errors.department && (
                        <p className="mt-1 text-sm text-red-400">{errors.department}</p>
                      )}
                    </div>
                  </motion.div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        onBlur={(e) => {
                          const error = validateField('password', e.target.value);
                          setErrors(prev => ({
                            ...prev,
                            password: error
                          }));
                        }}
                        className={`w-full bg-white/10 border ${errors.password ? 'border-red-500' : 'border-white/20'} rounded-xl pl-12 pr-12 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                        placeholder="Enter your password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white focus:outline-none"
                        tabIndex={-1} // Prevent tab focus on the button
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-sm text-red-400">{errors.password}</p>
                    )}
                  </div>
                </div>

                {activeTab === 'register' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        onBlur={(e) => {
                          const error = validateField('confirmPassword', e.target.value);
                          setErrors(prev => ({
                            ...prev,
                            confirmPassword: error
                          }));
                        }}
                        className={`w-full bg-white/10 border ${errors.confirmPassword ? 'border-red-500' : 'border-white/20'} rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                        placeholder="Re-enter your password"
                        required
                      />
                      {errors.confirmPassword && (
                        <p className="mt-1 text-sm text-red-400">{errors.confirmPassword}</p>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'login' ? (
                  <div className="flex items-center justify-between mb-4">
                    <label className="flex items-center">
                      <input type="checkbox" className="rounded bg-white/10 border-white/20 text-blue-500 focus:ring-blue-500" />
                      <span className="ml-2 text-sm text-gray-300">Remember me</span>
                    </label>
                    <button type="button" className="text-sm text-blue-400 hover:text-blue-300">
                      Forgot password?
                    </button>
                  </div>
                ) : null}

                <motion.button
                  whileHover={{ scale: isLoading ? 1 : 1.02 }}
                  whileTap={{ scale: isLoading ? 1 : 0.98 }}
                  type="submit"
                  disabled={isLoading}
                  aria-busy={isLoading}
                  className={`w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 py-3 rounded-xl font-semibold text-white transition-all duration-300 shadow-lg ${isLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {isLoading
                    ? (activeTab === 'login' ? 'Signing In…' : 'Creating Account…')
                    : (activeTab === 'login' ? 'Sign In' : 'Create Account')}
                </motion.button>

                {/* Social Login */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/20"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-slate-900 text-gray-400">Or continue with</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    className="bg-white/10 border border-white/20 rounded-xl py-3 px-4 flex items-center justify-center space-x-2 hover:bg-white/20 transition-colors"
                  >
                    <div className="w-5 h-5 bg-gradient-to-r from-red-500 to-orange-500 rounded"></div>
                    <span className="text-white">Google</span>
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    className="bg-white/10 border border-white/20 rounded-xl py-3 px-4 flex items-center justify-center space-x-2 hover:bg-white/20 transition-colors"
                  >
                    <Phone className="w-5 h-5 text-green-400" />
                    <span className="text-white">OTP</span>
                  </motion.button>
                </div>
              </form>
              </motion.div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Login;