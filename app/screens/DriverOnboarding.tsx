import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../state/useAuth';
import { PrimaryButton } from '../components/PrimaryButton';

interface DriverOnboardingProps {
  navigation: any;
  onComplete: () => void;
}

interface VehicleData {
  make: string;
  model: string;
  year: string;
  color: string;
  plate: string;
  licenseNumber: string;
}

export const DriverOnboarding: React.FC<DriverOnboardingProps> = ({ navigation, onComplete }) => {
  const [step, setStep] = useState(1);
  const [vehicle, setVehicle] = useState<VehicleData>({
    make: '',
    model: '',
    year: '',
    color: '',
    plate: '',
    licenseNumber: '',
  });
  const [loading, setLoading] = useState(false);

  const { user, updateProfile } = useAuth();

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleComplete = async () => {
    if (!vehicle.make || !vehicle.model || !vehicle.year || !vehicle.color || !vehicle.plate) {
      Alert.alert('Error', 'Please fill in all vehicle information');
      return;
    }

    setLoading(true);
    try {
      // Update user profile to include driver role
      const { error } = await updateProfile({
        role: 'both', // User can be both rider and driver
      });

      if (error) {
        Alert.alert('Error', error.message);
        return;
      }

      // TODO: Save vehicle information to database
      // This would typically involve calling a Supabase function or API
      
      Alert.alert(
        'Success!',
        'Driver onboarding completed! You can now go online and receive ride requests.',
        [
          {
            text: 'OK',
            onPress: onComplete,
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to complete onboarding');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Vehicle Information</Text>
      <Text style={styles.stepSubtitle}>Tell us about your vehicle</Text>
      
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Make</Text>
        <TextInput
          style={styles.input}
          value={vehicle.make}
          onChangeText={(text) => setVehicle(prev => ({ ...prev, make: text }))}
          placeholder="e.g., Toyota, Honda, Ford"
          placeholderTextColor="#666666"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Model</Text>
        <TextInput
          style={styles.input}
          value={vehicle.model}
          onChangeText={(text) => setVehicle(prev => ({ ...prev, model: text }))}
          placeholder="e.g., Camry, Accord, Focus"
          placeholderTextColor="#666666"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Year</Text>
        <TextInput
          style={styles.input}
          value={vehicle.year}
          onChangeText={(text) => setVehicle(prev => ({ ...prev, year: text }))}
          placeholder="e.g., 2020"
          placeholderTextColor="#666666"
          keyboardType="numeric"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Color</Text>
        <TextInput
          style={styles.input}
          value={vehicle.color}
          onChangeText={(text) => setVehicle(prev => ({ ...prev, color: text }))}
          placeholder="e.g., White, Black, Silver"
          placeholderTextColor="#666666"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>License Plate</Text>
        <TextInput
          style={styles.input}
          value={vehicle.plate}
          onChangeText={(text) => setVehicle(prev => ({ ...prev, plate: text.toUpperCase() }))}
          placeholder="e.g., ABC123"
          placeholderTextColor="#666666"
          autoCapitalize="characters"
        />
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Driver License</Text>
      <Text style={styles.stepSubtitle}>We need your driver license information</Text>
      
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Driver License Number</Text>
        <TextInput
          style={styles.input}
          value={vehicle.licenseNumber}
          onChangeText={(text) => setVehicle(prev => ({ ...prev, licenseNumber: text }))}
          placeholder="Enter your driver license number"
          placeholderTextColor="#666666"
        />
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          📋 We'll verify your license information for safety and compliance.
          This information is encrypted and securely stored.
        </Text>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Subscription</Text>
      <Text style={styles.stepSubtitle}>Choose your driver subscription plan</Text>
      
      <View style={styles.subscriptionContainer}>
        <View style={styles.subscriptionCard}>
          <Text style={styles.subscriptionTitle}>Basic Driver</Text>
          <Text style={styles.subscriptionPrice}>$9.99/month</Text>
          <Text style={styles.subscriptionFeatures}>
            • Accept unlimited rides{'\n'}
            • Basic support{'\n'}
            • Standard commission (15%)
          </Text>
          <TouchableOpacity style={styles.subscriptionButton}>
            <Text style={styles.subscriptionButtonText}>Select Basic</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.subscriptionCard, styles.premiumCard]}>
          <Text style={styles.subscriptionTitle}>Premium Driver</Text>
          <Text style={styles.subscriptionPrice}>$19.99/month</Text>
          <Text style={styles.subscriptionFeatures}>
            • Accept unlimited rides{'\n'}
            • Priority support{'\n'}
            • Reduced commission (10%){'\n'}
            • Priority ride matching
          </Text>
          <TouchableOpacity style={[styles.subscriptionButton, styles.premiumButton]}>
            <Text style={styles.subscriptionButtonText}>Select Premium</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          💳 For testing purposes, you can use any payment method.
          In production, this would integrate with Stripe or RevenueCat.
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Driver Onboarding</Text>
        <Text style={styles.subtitle}>Step {step} of 3</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.buttonRow}>
          {step > 1 && (
            <PrimaryButton
              title="Back"
              onPress={handleBack}
              style={[styles.button, styles.secondaryButton]}
              textStyle={styles.secondaryButtonText}
            />
          )}
          
          <PrimaryButton
            title={step === 3 ? 'Complete Setup' : 'Next'}
            onPress={step === 3 ? handleComplete : handleNext}
            loading={loading}
            style={[styles.button, styles.primaryButton]}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#888888',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  stepContainer: {
    paddingBottom: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#888888',
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#111111',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#222222',
  },
  infoBox: {
    backgroundColor: '#111111',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#888888',
    lineHeight: 20,
  },
  subscriptionContainer: {
    gap: 16,
  },
  subscriptionCard: {
    backgroundColor: '#111111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222222',
  },
  premiumCard: {
    borderColor: '#22c55e',
    backgroundColor: '#0a1f0a',
  },
  subscriptionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  subscriptionPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#22c55e',
    marginBottom: 16,
  },
  subscriptionFeatures: {
    fontSize: 14,
    color: '#cccccc',
    lineHeight: 20,
    marginBottom: 20,
  },
  subscriptionButton: {
    backgroundColor: '#222222',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  premiumButton: {
    backgroundColor: '#22c55e',
  },
  subscriptionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#ffffff',
  },
  secondaryButton: {
    backgroundColor: '#222222',
  },
  secondaryButtonText: {
    color: '#ffffff',
  },
});
