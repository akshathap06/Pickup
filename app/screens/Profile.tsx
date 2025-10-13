import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useAuth } from '../state/useAuth';
import { PrimaryButton } from '../components/PrimaryButton';

interface ProfileProps {
  navigation: any;
}

export const Profile: React.FC<ProfileProps> = ({ navigation }) => {
  const [fullName, setFullName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isDriver, setIsDriver] = useState(false);
  const [vehicle, setVehicle] = useState({
    make: '',
    model: '',
    year: '',
    color: '',
    plate: '',
  });

  const { user, profile, signOut, updateProfile } = useAuth();

  React.useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setIsDriver(profile.role === 'driver' || profile.role === 'both');
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }

    const newRole = isDriver 
      ? (profile?.role === 'both' ? 'both' : 'driver')
      : (profile?.role === 'both' ? 'rider' : 'rider');

    const { error } = await updateProfile({
      full_name: fullName.trim(),
      role: newRole as 'rider' | 'driver' | 'both',
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  const handleRoleToggle = (value: boolean) => {
    if (profile?.role === 'both') {
      setIsDriver(value);
    } else {
      Alert.alert(
        'Role Change',
        'To change your role, please contact support or create a new account.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleDriverOnboarding = () => {
    navigation.navigate('DriverOnboarding', {
      onComplete: () => {
        navigation.goBack();
        Alert.alert('Success', 'Driver onboarding completed! You can now go online.');
      }
    });
  };

  const handleSubscription = () => {
    navigation.navigate('Subscription');
  };

  const renderVehicleForm = () => {
    if (!isDriver) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vehicle Information</Text>
        
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Make</Text>
          <TextInput
            style={styles.input}
            value={vehicle.make}
            onChangeText={(text) => setVehicle(prev => ({ ...prev, make: text }))}
            placeholder="e.g., Toyota"
            placeholderTextColor="#666666"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Model</Text>
          <TextInput
            style={styles.input}
            value={vehicle.model}
            onChangeText={(text) => setVehicle(prev => ({ ...prev, model: text }))}
            placeholder="e.g., Camry"
            placeholderTextColor="#666666"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Year</Text>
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
          <Text style={styles.label}>Color</Text>
          <TextInput
            style={styles.input}
            value={vehicle.color}
            onChangeText={(text) => setVehicle(prev => ({ ...prev, color: text }))}
            placeholder="e.g., White"
            placeholderTextColor="#666666"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>License Plate</Text>
          <TextInput
            style={styles.input}
            value={vehicle.plate}
            onChangeText={(text) => setVehicle(prev => ({ ...prev, plate: text }))}
            placeholder="e.g., ABC123"
            placeholderTextColor="#666666"
            autoCapitalize="characters"
          />
        </View>

        <PrimaryButton
          title="Save Vehicle Info"
          onPress={() => {
            // TODO: Implement vehicle save functionality
            Alert.alert('Info', 'Vehicle information will be saved when you submit driver documents.');
          }}
          style={styles.saveButton}
        />
      </View>
    );
  };

  const renderDriverDocuments = () => {
    if (!isDriver) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Driver Documents</Text>
        <Text style={styles.sectionDescription}>
          Upload your driver's license, insurance, and registration documents.
        </Text>
        
        <View style={styles.documentList}>
          <TouchableOpacity style={styles.documentItem}>
            <Text style={styles.documentTitle}>Driver's License</Text>
            <Text style={styles.documentStatus}>Not uploaded</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.documentItem}>
            <Text style={styles.documentTitle}>Insurance</Text>
            <Text style={styles.documentStatus}>Not uploaded</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.documentItem}>
            <Text style={styles.documentTitle}>Registration</Text>
            <Text style={styles.documentStatus}>Not uploaded</Text>
          </TouchableOpacity>
        </View>

        <PrimaryButton
          title="Upload Documents"
          onPress={() => {
            // TODO: Implement document upload functionality
            Alert.alert('Info', 'Document upload functionality will be implemented.');
          }}
          variant="ghost"
          style={styles.uploadButton}
        />
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
              <Text style={styles.editButton}>
                {isEditing ? 'Cancel' : 'Edit'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              placeholderTextColor="#666666"
              editable={isEditing}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, styles.disabledInput]}
              value={user?.email || ''}
              editable={false}
            />
          </View>

          {profile?.role === 'both' && (
            <View style={styles.roleContainer}>
              <Text style={styles.label}>Active Role</Text>
              <View style={styles.roleToggle}>
                <Text style={styles.roleLabel}>Driver Mode</Text>
                <Switch
                  value={isDriver}
                  onValueChange={handleRoleToggle}
                  trackColor={{ false: '#222222', true: '#ffffff' }}
                  thumbColor={isDriver ? '#000000' : '#ffffff'}
                />
              </View>
            </View>
          )}

          {isEditing && (
            <PrimaryButton
              title="Save Changes"
              onPress={handleSaveProfile}
              style={styles.saveButton}
            />
          )}
        </View>

        {renderVehicleForm()}
        {renderDriverDocuments()}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driver Features</Text>
          
          <TouchableOpacity style={styles.accountItem} onPress={handleDriverOnboarding}>
            <Text style={styles.accountItemText}>Driver Onboarding</Text>
            <Text style={styles.accountItemArrow}>→</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.accountItem} onPress={handleSubscription}>
            <Text style={styles.accountItemText}>Subscription</Text>
            <Text style={styles.accountItemArrow}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <TouchableOpacity style={styles.accountItem} onPress={handleSignOut}>
            <Text style={styles.accountItemText}>Sign Out</Text>
            <Text style={styles.accountItemArrow}>→</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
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
  },
  content: {
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  sectionDescription: {
    fontSize: 14,
    color: '#888888',
    marginBottom: 16,
    lineHeight: 20,
  },
  editButton: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '600',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#222222',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
  },
  disabledInput: {
    backgroundColor: '#111111',
    color: '#888888',
  },
  roleContainer: {
    marginTop: 8,
  },
  roleToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111111',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  roleLabel: {
    fontSize: 16,
    color: '#ffffff',
  },
  saveButton: {
    marginTop: 16,
  },
  documentList: {
    marginBottom: 16,
  },
  documentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111111',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  documentTitle: {
    fontSize: 16,
    color: '#ffffff',
  },
  documentStatus: {
    fontSize: 14,
    color: '#888888',
  },
  uploadButton: {
    width: '100%',
  },
  accountItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111111',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
  },
  accountItemText: {
    fontSize: 16,
    color: '#ffffff',
  },
  accountItemArrow: {
    fontSize: 16,
    color: '#888888',
  },
});
