import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { useAuth } from '../state/useAuth';
import { PrimaryButton } from '../components/PrimaryButton';

interface SubscriptionScreenProps {
  navigation: any;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  features: string[];
  commission: number;
  priority: boolean;
}

export const SubscriptionScreen: React.FC<SubscriptionScreenProps> = ({ navigation }) => {
  const [activePlan, setActivePlan] = useState<string | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [autoRenew, setAutoRenew] = useState(true);
  const [loading, setLoading] = useState(false);

  const { user, profile } = useAuth();

  const plans: SubscriptionPlan[] = [
    {
      id: 'basic',
      name: 'Basic Driver',
      price: 9.99,
      features: [
        'Accept unlimited rides',
        'Basic customer support',
        'Standard commission (15%)',
        'Basic analytics',
      ],
      commission: 15,
      priority: false,
    },
    {
      id: 'premium',
      name: 'Premium Driver',
      price: 19.99,
      features: [
        'Accept unlimited rides',
        'Priority customer support',
        'Reduced commission (10%)',
        'Advanced analytics',
        'Priority ride matching',
        'Bonus rewards program',
      ],
      commission: 10,
      priority: true,
    },
    {
      id: 'pro',
      name: 'Pro Driver',
      price: 39.99,
      features: [
        'Accept unlimited rides',
        'VIP customer support',
        'Minimal commission (5%)',
        'Premium analytics',
        'Highest priority matching',
        'Bonus rewards program',
        'Exclusive driver perks',
        'Dedicated account manager',
      ],
      commission: 5,
      priority: true,
    },
  ];

  useEffect(() => {
    // Mock checking current subscription status
    // In production, this would check RevenueCat or your payment system
    checkSubscriptionStatus();
  }, []);

  const checkSubscriptionStatus = async () => {
    try {
      // Mock API call - replace with real subscription check
      setActivePlan('basic');
      setIsSubscribed(true);
    } catch (error) {
      console.error('Failed to check subscription status:', error);
    }
  };

  const handleSubscribe = async (planId: string) => {
    setLoading(true);
    try {
      // Mock subscription process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setActivePlan(planId);
      setIsSubscribed(true);
      
      Alert.alert(
        'Subscription Active!',
        `You've successfully subscribed to the ${plans.find(p => p.id === planId)?.name} plan.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to process subscription. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = () => {
    Alert.alert(
      'Cancel Subscription',
      'Are you sure you want to cancel your subscription? You\'ll lose access to driver features.',
      [
        { text: 'Keep Subscription', style: 'cancel' },
        {
          text: 'Cancel',
          style: 'destructive',
          onPress: () => {
            setActivePlan(null);
            setIsSubscribed(false);
          },
        },
      ]
    );
  };

  const handleUpgrade = async (planId: string) => {
    if (!isSubscribed) {
      await handleSubscribe(planId);
      return;
    }

    setLoading(true);
    try {
      // Mock upgrade process
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setActivePlan(planId);
      
      Alert.alert(
        'Upgraded Successfully!',
        `You've been upgraded to the ${plans.find(p => p.id === planId)?.name} plan.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to upgrade subscription. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderPlan = (plan: SubscriptionPlan) => {
    const isActive = activePlan === plan.id;
    const isUpgrade = isSubscribed && !isActive;
    const isDowngrade = isSubscribed && activePlan && plans.findIndex(p => p.id === activePlan) > plans.findIndex(p => p.id === plan.id);

    return (
      <View key={plan.id} style={[styles.planCard, isActive && styles.activePlanCard]}>
        {isActive && (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>CURRENT PLAN</Text>
          </View>
        )}
        
        <Text style={styles.planName}>{plan.name}</Text>
        <Text style={styles.planPrice}>${plan.price}/month</Text>
        
        <View style={styles.commissionContainer}>
          <Text style={styles.commissionLabel}>Commission Rate:</Text>
          <Text style={styles.commissionValue}>{plan.commission}%</Text>
        </View>

        <View style={styles.featuresContainer}>
          {plan.features.map((feature, index) => (
            <View key={index} style={styles.featureRow}>
              <Text style={styles.featureIcon}>✓</Text>
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>

        {plan.priority && (
          <View style={styles.priorityBadge}>
            <Text style={styles.priorityText}>PRIORITY MATCHING</Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.planButton,
            isActive && styles.activePlanButton,
            isUpgrade && styles.upgradeButton,
          ]}
          onPress={() => {
            if (isActive) return;
            if (isUpgrade || !isSubscribed) {
              handleSubscribe(plan.id);
            } else {
              handleUpgrade(plan.id);
            }
          }}
          disabled={loading}
        >
          <Text style={[
            styles.planButtonText,
            isActive && styles.activePlanButtonText,
            isUpgrade && styles.upgradeButtonText,
          ]}>
            {isActive ? 'Current Plan' : isSubscribed ? 'Upgrade' : 'Subscribe'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Driver Subscription</Text>
        <Text style={styles.subtitle}>
          Choose a plan that fits your driving goals
        </Text>
      </View>

      {isSubscribed && (
        <View style={styles.currentStatusContainer}>
          <Text style={styles.statusTitle}>Current Status</Text>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Plan:</Text>
            <Text style={styles.statusValue}>
              {plans.find(p => p.id === activePlan)?.name || 'None'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Auto-renew:</Text>
            <Switch
              value={autoRenew}
              onValueChange={setAutoRenew}
              trackColor={{ false: '#222222', true: '#22c55e' }}
              thumbColor={autoRenew ? '#ffffff' : '#888888'}
            />
          </View>
          
          <PrimaryButton
            title="Cancel Subscription"
            onPress={handleCancelSubscription}
            style={styles.cancelButton}
            textStyle={styles.cancelButtonText}
          />
        </View>
      )}

      <View style={styles.plansContainer}>
        {plans.map(renderPlan)}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          💳 For testing purposes, all payments are simulated. In production, 
          this would integrate with Stripe or RevenueCat for secure payment processing.
        </Text>
        
        <Text style={styles.footerText}>
          🔒 Your payment information is encrypted and securely stored. 
          You can cancel your subscription at any time.
        </Text>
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888888',
  },
  currentStatusContainer: {
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: '#111111',
    borderRadius: 16,
    padding: 20,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusLabel: {
    fontSize: 16,
    color: '#888888',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  cancelButton: {
    backgroundColor: '#ef4444',
    marginTop: 16,
  },
  cancelButtonText: {
    color: '#ffffff',
  },
  plansContainer: {
    paddingHorizontal: 24,
    gap: 16,
  },
  planCard: {
    backgroundColor: '#111111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222222',
    position: 'relative',
  },
  activePlanCard: {
    borderColor: '#22c55e',
    backgroundColor: '#0a1f0a',
  },
  activeBadge: {
    position: 'absolute',
    top: -1,
    right: 20,
    backgroundColor: '#22c55e',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#000000',
  },
  planName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  planPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#22c55e',
    marginBottom: 16,
  },
  commissionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#222222',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  commissionLabel: {
    fontSize: 14,
    color: '#888888',
  },
  commissionValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#22c55e',
  },
  featuresContainer: {
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureIcon: {
    fontSize: 14,
    color: '#22c55e',
    marginRight: 8,
    fontWeight: '700',
  },
  featureText: {
    fontSize: 14,
    color: '#cccccc',
    flex: 1,
  },
  priorityBadge: {
    backgroundColor: '#22c55e',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#000000',
  },
  planButton: {
    backgroundColor: '#222222',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activePlanButton: {
    backgroundColor: '#22c55e',
  },
  upgradeButton: {
    backgroundColor: '#3b82f6',
  },
  planButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  activePlanButtonText: {
    color: '#000000',
  },
  upgradeButtonText: {
    color: '#ffffff',
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  footerText: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 18,
    marginBottom: 12,
  },
});
