import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider, useAuth } from './app/state/useAuth';

// Auth Screens
import { AuthWelcome } from './app/screens/AuthWelcome';
import { SignIn } from './app/screens/SignIn';
import { SignUp } from './app/screens/SignUp';

// Main App Screens
import { RiderHome } from './app/screens/RiderHome';
import { DriverHome } from './app/screens/DriverHome';
import { RideDetail } from './app/screens/RideDetail';
import { Profile } from './app/screens/Profile';
import { DriverOnboarding } from './app/screens/DriverOnboarding';
import { SubscriptionScreen } from './app/screens/SubscriptionScreen';
import { DriverSelection } from './app/screens/DriverSelection';

import './global.css';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AuthStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: '#000000' },
    }}
  >
    <Stack.Screen name="AuthWelcome" component={AuthWelcome} />
    <Stack.Screen name="SignIn" component={SignIn} />
    <Stack.Screen name="SignUp" component={SignUp} />
  </Stack.Navigator>
);

const TabNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: '#000000',
        borderTopColor: '#222222',
        borderTopWidth: 1,
      },
      tabBarActiveTintColor: '#ffffff',
      tabBarInactiveTintColor: '#666666',
      tabBarLabelStyle: {
        fontSize: 12,
        fontWeight: '600',
      },
    }}
  >
    <Tab.Screen 
      name="RiderHome" 
      component={RiderHome}
      options={{
        title: 'Ride',
        tabBarIcon: () => null,
      }}
    />
    <Tab.Screen 
      name="DriverHome" 
      component={DriverHome}
      options={{
        title: 'Drive',
        tabBarIcon: () => null,
      }}
    />
    <Tab.Screen 
      name="Profile" 
      component={Profile}
      options={{
        title: 'Profile',
        tabBarIcon: () => null,
      }}
    />
  </Tab.Navigator>
);

const AppStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: '#000000' },
    }}
  >
    <Stack.Screen name="Tabs" component={TabNavigator} />
    <Stack.Screen 
      name="RideDetail" 
      component={RideDetail}
      options={{
        headerShown: true,
        headerTitle: 'Ride Details',
        headerStyle: { backgroundColor: '#000000' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { color: '#ffffff' },
      }}
    />
    <Stack.Screen 
      name="DriverOnboarding" 
      options={{
        headerShown: true,
        headerTitle: 'Driver Setup',
        headerStyle: { backgroundColor: '#000000' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { color: '#ffffff' },
      }}
    >
      {(props) => (
        <DriverOnboarding {...props} onComplete={() => props.navigation.goBack()} />
      )}
    </Stack.Screen>
    <Stack.Screen 
      name="Subscription" 
      component={SubscriptionScreen}
      options={{
        headerShown: true,
        headerTitle: 'Subscription',
        headerStyle: { backgroundColor: '#000000' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { color: '#ffffff' },
      }}
    />
    <Stack.Screen 
      name="DriverSelection" 
      options={{
        headerShown: true,
        headerTitle: 'Choose Driver',
        headerStyle: { backgroundColor: '#000000' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { color: '#ffffff' },
      }}
    >
      {(props) => <DriverSelection {...(props as any)} />}
    </Stack.Screen>
  </Stack.Navigator>
);

const AppNavigator = () => {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return null; // You could add a loading screen here
  }

  return (
    <NavigationContainer>
      {session ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <StatusBar style="light" backgroundColor="#000000" />
        <AppNavigator />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
