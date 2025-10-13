// Mock RevenueCat for development in Expo Go
const RC_API_KEY = process.env.EXPO_PUBLIC_RC_API_KEY;

// Mock Purchases object for development
const MockPurchases = {
  configure: async () => {
    console.log('Mock RevenueCat configured');
  },
  getCustomerInfo: async () => ({
    entitlements: { active: {} }
  }),
  presentCodeRedemptionSheet: async () => true,
  getOfferings: async () => null,
  restorePurchases: async () => ({
    entitlements: { active: {} }
  })
};

// Use mock in development, real RevenueCat in production builds
let Purchases: any;
try {
  // Try to import the real RevenueCat module
  Purchases = require('react-native-purchases').default;
} catch (error) {
  // Use mock if native module is not available (Expo Go)
  console.warn('Using mock RevenueCat for development');
  Purchases = MockPurchases;
}

export const initPurchases = async (userId: string): Promise<void> => {
  if (!RC_API_KEY) {
    console.warn('RevenueCat API key not found');
    return;
  }

  try {
    await Purchases.configure({
      apiKey: RC_API_KEY,
      appUserID: userId,
    });

    console.log('RevenueCat initialized successfully');
  } catch (error) {
    console.error('Failed to initialize RevenueCat:', error);
  }
};

export const isDriverActive = async (): Promise<boolean> => {
  try {
    const customerInfo: any = await Purchases.getCustomerInfo();
    return customerInfo.entitlements.active['driver_pro'] !== undefined;
  } catch (error) {
    console.error('Failed to check driver subscription:', error);
    return false;
  }
};

export const presentPaywall = async (): Promise<boolean> => {
  try {
    const offerings = await Purchases.getOfferings();
    const currentOffering = offerings?.current;

    if (!currentOffering) {
      console.warn('No offerings available');
      return false;
    }

    const paywallResult = await Purchases.presentCodeRedemptionSheet();
    return paywallResult;
  } catch (error) {
    console.error('Failed to present paywall:', error);
    return false;
  }
};

export const getOfferings = async (): Promise<any> => {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings?.current;
  } catch (error) {
    console.error('Failed to get offerings:', error);
    return null;
  }
};

export const restorePurchases = async (): Promise<boolean> => {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return customerInfo.entitlements.active['driver_pro'] !== undefined;
  } catch (error) {
    console.error('Failed to restore purchases:', error);
    return false;
  }
};
