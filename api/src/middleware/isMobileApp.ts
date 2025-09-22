import { Request } from 'express'

/**
 * Check if the request is from a mobile app
 */
export const isMobileApp = (req: Request): boolean => {
  const userAgent = req.headers['user-agent'] || ''
  const isExpo = req.headers['x-expo-client'] || userAgent.includes('Expo')
  const isReactNative = userAgent.includes('ReactNative') || userAgent.includes('React Native')
  const isClientType = req.headers['x-client-type'] === 'mobile'
  const isPlatform = req.headers['x-platform'] === 'mobile'
  
  return !!(isExpo || isReactNative || isClientType || isPlatform)
}
