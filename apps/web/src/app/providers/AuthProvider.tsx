/**
 * App-wide auth boundary. The implementation lives in the auth module so feature
 * modules can call `useAuth()` through the module's public index without importing app code.
 */
export { AuthProvider, useAuth } from '@/modules/auth';
