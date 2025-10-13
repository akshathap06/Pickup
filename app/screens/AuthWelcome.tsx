import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PrimaryButton } from '../components/PrimaryButton';

interface AuthWelcomeProps {
  navigation: any;
}

export const AuthWelcome: React.FC<AuthWelcomeProps> = ({ navigation }) => {
  const onSignIn = () => navigation.navigate('SignIn');
  const onCreateAccount = () => navigation.navigate('SignUp');
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>pickUp</Text>
        <Text style={styles.subtitle}>
          Your ride, your way
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <PrimaryButton
          title="Sign In"
          onPress={onSignIn}
          style={styles.button}
        />
        <PrimaryButton
          title="Create Account"
          onPress={onCreateAccount}
          variant="ghost"
          style={styles.button}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 18,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 24,
  },
  buttonContainer: {
    gap: 16,
  },
  button: {
    width: '100%',
  },
});
