export type AdminMenuId =
  | 'dashboard'
  | 'user_management'
  | 'orders'
  | 'category'
  | 'products'
  | 'stocks'
  | 'customers'
  | 'ordering'
  | 'activity_log'
  | 'landing';

export interface AdminMenuItem {
  id: AdminMenuId;
  label: string;
  icon: string;
  adminOnly?: boolean;
  /** Scroll target on mobile dashboard */
  section?: 'home' | 'schedule' | 'products' | 'stock' | 'notifications';
  webOnly?: boolean;
}

/** Mirrors Symfony `base.html.twig` sidebar for admin */
export const ADMIN_MENU_ITEMS: AdminMenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '🏠', section: 'home' },
  { id: 'user_management', label: 'User Management', icon: '⚙️', adminOnly: true, webOnly: true },
  { id: 'orders', label: 'Orders', icon: '🛍️', section: 'schedule' },
  { id: 'category', label: 'Category', icon: '📁', webOnly: true },
  { id: 'products', label: 'Products', icon: '🎨', section: 'products' },
  { id: 'stocks', label: 'Stocks', icon: '📦', section: 'stock' },
  { id: 'customers', label: 'Customers', icon: '👥', adminOnly: true, webOnly: true },
  { id: 'ordering', label: 'Ordering', icon: '🛒', webOnly: true },
  { id: 'activity_log', label: 'Activity Log', icon: '📜', adminOnly: true },
  { id: 'landing', label: 'Landing Page', icon: '🌐', adminOnly: true, webOnly: true },
];

export type AdminBottomTab = 'home' | 'orders' | 'products' | 'stock' | 'profile';

export const ADMIN_BOTTOM_TABS: { id: AdminBottomTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'orders', label: 'Orders', icon: '🛍️' },
  { id: 'products', label: 'Products', icon: '🎨' },
  { id: 'stock', label: 'Stock', icon: '📦' },
  { id: 'profile', label: 'Profile', icon: '👤' },
];
