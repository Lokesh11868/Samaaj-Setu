// Department to category mapping utility
export interface IssueCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  backendCategory: string; // Maps to backend enum values
}

// Department to categories mapping
export const DEPARTMENT_CATEGORIES: Record<string, IssueCategory[]> = {
  // Public Works Department
  'Public Works': [
    { 
      id: 'road', 
      name: 'Road Issues', 
      icon: '🛣️', 
      description: 'Potholes, damaged roads, traffic issues',
      backendCategory: 'Road Infrastructure'
    }
  ],
  
  // Water Department
  'Water Department': [
    { 
      id: 'water', 
      name: 'Water & Drainage', 
      icon: '💧', 
      description: 'Water supply, sewage, flooding',
      backendCategory: 'Water Supply'
    }
  ],
  
  // Sanitation Department
  'Sanitation': [
    { 
      id: 'waste', 
      name: 'Waste Management', 
      icon: '🗑️', 
      description: 'Garbage collection, littering, cleanliness',
      backendCategory: 'Waste Management'
    }
  ],
  
  // Electricity Board
  'Electricity Board': [
    { 
      id: 'electricity', 
      name: 'Electricity', 
      icon: '⚡', 
      description: 'Power outages, street lights',
      backendCategory: 'Street Lighting'
    }
  ],
  
  // Police Department
  'Police Department': [
    { 
      id: 'safety', 
      name: 'Public Safety', 
      icon: '🚨', 
      description: 'Crime, security, emergency services',
      backendCategory: 'Public Safety'
    }
  ],
  
  // Environment Department
  'Environment Department': [
    { 
      id: 'environment', 
      name: 'Environment', 
      icon: '🌱', 
      description: 'Pollution, noise, air quality',
      backendCategory: 'Environmental'
    }
  ],
  
  // Transport Authority
  'Transport Authority': [
    { 
      id: 'transport', 
      name: 'Transportation', 
      icon: '🚌', 
      description: 'Public transport, traffic management',
      backendCategory: 'Transportation'
    }
  ],
  
  // Health Department
  'Health Department': [
    { 
      id: 'health', 
      name: 'Healthcare', 
      icon: '🏥', 
      description: 'Public health, medical facilities',
      backendCategory: 'Healthcare'
    }
  ],
  
  // Education Department
  'Education Department': [
    { 
      id: 'education', 
      name: 'Education', 
      icon: '🎓', 
      description: 'Schools, educational facilities',
      backendCategory: 'Education'
    }
  ],
  
  // General Administration (fallback)
  'General Administration': [
    { 
      id: 'other', 
      name: 'Other Issues', 
      icon: '📋', 
      description: 'General civic issues',
      backendCategory: 'Other'
    }
  ]
};

/**
 * Given a frontend category id (e.g., 'waste'), return the backend department name
 * (e.g., 'Sanitation') that handles it.
 */
export const getDepartmentForCategoryId = (categoryId: string): string | undefined => {
  for (const [department, categories] of Object.entries(DEPARTMENT_CATEGORIES)) {
    if (categories.some(cat => cat.id === categoryId)) {
      return department;
    }
  }
  return undefined;
};

// Default categories for citizens (all categories available)
export const DEFAULT_CITIZEN_CATEGORIES: IssueCategory[] = [
  { id: 'road', name: 'Road Issues', icon: '🛣️', description: 'Potholes, damaged roads, traffic issues', backendCategory: 'Road Infrastructure' },
  { id: 'waste', name: 'Waste Management', icon: '🗑️', description: 'Garbage collection, littering, cleanliness', backendCategory: 'Waste Management' },
  { id: 'water', name: 'Water & Drainage', icon: '💧', description: 'Water supply, sewage, flooding', backendCategory: 'Water Supply' },
  { id: 'electricity', name: 'Electricity', icon: '⚡', description: 'Power outages, street lights', backendCategory: 'Street Lighting' },
  { id: 'safety', name: 'Public Safety', icon: '🚨', description: 'Crime, security, emergency services', backendCategory: 'Public Safety' },
  { id: 'environment', name: 'Environment', icon: '🌱', description: 'Pollution, noise, air quality', backendCategory: 'Environmental' },
  { id: 'transport', name: 'Transportation', icon: '🚌', description: 'Public transport, traffic management', backendCategory: 'Transportation' },
  { id: 'health', name: 'Healthcare', icon: '🏥', description: 'Public health, medical facilities', backendCategory: 'Healthcare' },
  { id: 'education', name: 'Education', icon: '🎓', description: 'Schools, educational facilities', backendCategory: 'Education' },
  { id: 'other', name: 'Other Issues', icon: '📋', description: 'General civic issues', backendCategory: 'Other' }
];

/**
 * Get available issue categories based on user's role and department
 * @param userRole - User's role (citizen, municipal_staff, department_head, super_admin)
 * @param userDepartment - User's department (only for staff and department heads)
 * @returns Array of available issue categories
 */
export const getAvailableCategories = (
  userRole: string, 
  userDepartment?: string
): IssueCategory[] => {
  // Citizens can report any type of issue
  if (userRole === 'citizen') {
    return DEFAULT_CITIZEN_CATEGORIES;
  }
  
  // Super admins can handle all categories
  if (userRole === 'super_admin') {
    return DEFAULT_CITIZEN_CATEGORIES;
  }
  
  // Staff and department heads should only handle issues in their department
  if ((userRole === 'municipal_staff' || userRole === 'department_head') && userDepartment) {
    const departmentCategories = DEPARTMENT_CATEGORIES[userDepartment];
    if (departmentCategories) {
      return departmentCategories;
    }
  }
  
  // Fallback to general administration categories
  return DEPARTMENT_CATEGORIES['General Administration'] || [];
};

/**
 * Get the backend category enum value from frontend category id
 * @param categoryId - Frontend category id
 * @param userDepartment - User's department (for validation)
 * @returns Backend category enum value
 */
export const getBackendCategory = (categoryId: string, userDepartment?: string): string => {
  // First check department-specific categories
  if (userDepartment && DEPARTMENT_CATEGORIES[userDepartment]) {
    const category = DEPARTMENT_CATEGORIES[userDepartment].find(cat => cat.id === categoryId);
    if (category) {
      return category.backendCategory;
    }
  }
  
  // Fallback to searching all categories
  for (const categories of Object.values(DEPARTMENT_CATEGORIES)) {
    const category = categories.find(cat => cat.id === categoryId);
    if (category) {
      return category.backendCategory;
    }
  }
  
  // Default fallback
  return 'Other';
};

/**
 * Validate if a user can submit an issue of a specific category
 * @param userRole - User's role
 * @param userDepartment - User's department
 * @param categoryId - Category ID to validate
 * @returns boolean indicating if the user can submit this category
 */
export const canUserSubmitCategory = (
  userRole: string,
  userDepartment: string | undefined,
  categoryId: string
): boolean => {
  const availableCategories = getAvailableCategories(userRole, userDepartment);
  return availableCategories.some(cat => cat.id === categoryId);
};
