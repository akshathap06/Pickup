// Advanced pricing calculator with dynamic rates
// Implements Uber/Lyft-style pricing algorithms

export const PRICING_CONSTANTS = {
  BASE_FARE_CENTS: 200, // $2.00
  RATE_PER_KM_CENTS: 125, // $1.25 per km
  RATE_PER_MIN_CENTS: 25, // $0.25 per min
  MINIMUM_FARE_CENTS: 500, // $5.00 minimum
  MAXIMUM_FARE_CENTS: 10000, // $100.00 maximum
};

// Dynamic pricing multipliers based on demand/time
export const DYNAMIC_PRICING = {
  PEAK_HOURS: [7, 8, 9, 17, 18, 19, 20], // Rush hours
  WEEKEND_MULTIPLIER: 1.2, // 20% more on weekends
  PEAK_MULTIPLIER: 1.5, // 50% more during peak hours
  NIGHT_MULTIPLIER: 1.3, // 30% more at night (10 PM - 6 AM)
  DISTANCE_MULTIPLIER_THRESHOLD: 10, // km
  LONG_DISTANCE_DISCOUNT: 0.8, // 20% discount for long rides
};

export interface PricingEstimate {
  distance_km: number;
  duration_min: number;
  est_price_cents: number;
}

export const calculatePrice = (
  distanceKm: number,
  durationMin: number,
  options: {
    surgeMultiplier?: number;
    timeOfDay?: Date;
  } = {}
): PricingEstimate => {
  // Validate inputs
  if (!distanceKm || !durationMin || distanceKm <= 0 || durationMin <= 0) {
    console.warn('Invalid distance or duration:', { distanceKm, durationMin });
    return {
      distance_km: 0,
      duration_min: 0,
      est_price_cents: PRICING_CONSTANTS.MINIMUM_FARE_CENTS,
    };
  }

  const baseFare = PRICING_CONSTANTS.BASE_FARE_CENTS;
  
  // Distance-based pricing with long-distance discount
  let distanceRate = PRICING_CONSTANTS.RATE_PER_KM_CENTS;
  if (distanceKm > DYNAMIC_PRICING.DISTANCE_MULTIPLIER_THRESHOLD) {
    distanceRate = Math.round(distanceRate * DYNAMIC_PRICING.LONG_DISTANCE_DISCOUNT);
  }
  const distanceFare = Math.round(distanceKm * distanceRate);
  
  // Time-based pricing
  const timeFare = Math.round(durationMin * PRICING_CONSTANTS.RATE_PER_MIN_CENTS);
  
  // Calculate base price
  let totalPrice = baseFare + distanceFare + timeFare;
  
  // Apply dynamic pricing
  const multiplier = calculateDynamicMultiplier(options.timeOfDay, options.surgeMultiplier);
  totalPrice = Math.round(totalPrice * multiplier);
  
  // Apply minimum and maximum limits
  totalPrice = Math.max(totalPrice, PRICING_CONSTANTS.MINIMUM_FARE_CENTS);
  totalPrice = Math.min(totalPrice, PRICING_CONSTANTS.MAXIMUM_FARE_CENTS);

  return {
    distance_km: Math.round(distanceKm * 100) / 100, // Round to 2 decimal places
    duration_min: Math.round(durationMin),
    est_price_cents: totalPrice,
  };
};

export const calculateDynamicMultiplier = (
  timeOfDay: Date = new Date(),
  surgeMultiplier: number = 1.0
): number => {
  let multiplier = surgeMultiplier;
  
  const hour = timeOfDay.getHours();
  const dayOfWeek = timeOfDay.getDay(); // 0 = Sunday, 6 = Saturday
  
  // Weekend multiplier
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    multiplier *= DYNAMIC_PRICING.WEEKEND_MULTIPLIER;
  }
  
  // Peak hours multiplier (rush hour)
  if (DYNAMIC_PRICING.PEAK_HOURS.includes(hour)) {
    multiplier *= DYNAMIC_PRICING.PEAK_MULTIPLIER;
  }
  
  // Night time multiplier (10 PM - 6 AM)
  if (hour >= 22 || hour <= 6) {
    multiplier *= DYNAMIC_PRICING.NIGHT_MULTIPLIER;
  }
  
  return multiplier;
};

export const formatPrice = (priceCents: number): string => {
  if (!priceCents || isNaN(priceCents) || priceCents <= 0) {
    return '$0.00';
  }
  const dollars = priceCents / 100;
  return `$${dollars.toFixed(2)}`;
};

export const formatDistance = (distanceKm: number): string => {
  if (!distanceKm || isNaN(distanceKm) || distanceKm <= 0) {
    return '0.0 km';
  }
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm.toFixed(1)}km`;
};

export const formatDuration = (durationMin: number): string => {
  if (!durationMin || isNaN(durationMin) || durationMin <= 0) {
    return '0 min';
  }
  if (durationMin < 60) {
    return `${Math.round(durationMin)} min`;
  }
  
  const hours = Math.floor(durationMin / 60);
  const minutes = Math.round(durationMin % 60);
  
  if (minutes === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${minutes}m`;
};

// Calculate distance between two coordinates using Haversine formula
export const calculateDistance = (
  point1: { latitude: number; longitude: number },
  point2: { latitude: number; longitude: number }
): number => {
  // Validate inputs
  if (!point1 || !point2 || 
      typeof point1.latitude !== 'number' || typeof point1.longitude !== 'number' ||
      typeof point2.latitude !== 'number' || typeof point2.longitude !== 'number') {
    console.warn('Invalid coordinates:', { point1, point2 });
    return 0;
  }

  // Check for same location
  if (point1.latitude === point2.latitude && point1.longitude === point2.longitude) {
    return 0;
  }

  const R = 6371; // Earth's radius in kilometers
  const dLat = (point2.latitude - point1.latitude) * Math.PI / 180;
  const dLon = (point2.longitude - point1.longitude) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.latitude * Math.PI / 180) * Math.cos(point2.latitude * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  
  console.log('Distance calculated:', { 
    from: point1, 
    to: point2, 
    distance: `${distance.toFixed(2)}km` 
  });
  
  return distance;
};

// Estimate travel time based on distance and traffic conditions
export const estimateTravelTime = (
  distanceKm: number,
  options: {
    trafficMultiplier?: number;
    timeOfDay?: Date;
  } = {}
): number => {
  const baseSpeedKmh = 25; // Average city speed
  const trafficMultiplier = options.trafficMultiplier || 1.0;
  const timeOfDay = options.timeOfDay || new Date();
  
  // Adjust speed based on time of day
  const hour = timeOfDay.getHours();
  let speedAdjustment = 1.0;
  
  // Rush hour traffic (slower)
  if (DYNAMIC_PRICING.PEAK_HOURS.includes(hour)) {
    speedAdjustment = 0.6; // 40% slower during rush hour
  }
  
  // Night time (faster)
  if (hour >= 22 || hour <= 6) {
    speedAdjustment = 1.3; // 30% faster at night
  }
  
  const effectiveSpeed = baseSpeedKmh * speedAdjustment * trafficMultiplier;
  const timeHours = distanceKm / effectiveSpeed;
  const timeMinutes = Math.max(timeHours * 60, 2); // Minimum 2 minutes
  
  console.log('Time estimated:', { 
    distanceKm, 
    effectiveSpeed: `${effectiveSpeed.toFixed(1)}km/h`, 
    timeMinutes: `${timeMinutes.toFixed(1)}min` 
  });
  
  return timeMinutes;
};

// Client-side pricing with advanced rate algorithm
export const getClientPriceQuote = async (
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
  options: {
    surgeMultiplier?: number;
    timeOfDay?: Date;
    trafficMultiplier?: number;
  } = {}
): Promise<PricingEstimate> => {
  console.log('getClientPriceQuote called with:', { origin, destination, options });
  
  // Validate coordinates first
  if (!origin || !destination || 
      typeof origin.latitude !== 'number' || typeof origin.longitude !== 'number' ||
      typeof destination.latitude !== 'number' || typeof destination.longitude !== 'number' ||
      isNaN(origin.latitude) || isNaN(origin.longitude) ||
      isNaN(destination.latitude) || isNaN(destination.longitude)) {
    console.warn('Invalid coordinates provided to getClientPriceQuote:', { origin, destination });
    return {
      distance_km: 0,
      duration_min: 0,
      est_price_cents: PRICING_CONSTANTS.MINIMUM_FARE_CENTS,
    };
  }

  try {
    // Import getRouteInfo dynamically to avoid circular dependencies
    const { getRouteInfo } = await import('./location');
    
    const routeInfo = await getRouteInfo(origin, destination);
    
    if (!routeInfo) {
      console.warn('Failed to get route info, using fallback calculation');
      const distanceKm = calculateDistance(origin, destination);
      const durationMin = estimateTravelTime(distanceKm, options);
      return calculatePrice(distanceKm, durationMin, options);
    }
    
    console.log('Using route info for pricing:', routeInfo);
    return calculatePrice(routeInfo.distance, routeInfo.duration, options);
    
  } catch (error) {
    console.error('Error in getClientPriceQuote:', error);
    // Fallback to basic calculation
    const distanceKm = calculateDistance(origin, destination);
    const durationMin = estimateTravelTime(distanceKm, options);
    return calculatePrice(distanceKm, durationMin, options);
  }
};

// Get pricing breakdown for transparency
export const getPricingBreakdown = async (
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
  options: {
    surgeMultiplier?: number;
    timeOfDay?: Date;
    trafficMultiplier?: number;
  } = {}
) => {
  // Validate coordinates first
  if (!origin || !destination || 
      typeof origin.latitude !== 'number' || typeof origin.longitude !== 'number' ||
      typeof destination.latitude !== 'number' || typeof destination.longitude !== 'number' ||
      isNaN(origin.latitude) || isNaN(origin.longitude) ||
      isNaN(destination.latitude) || isNaN(destination.longitude)) {
    console.warn('Invalid coordinates provided to getPricingBreakdown:', { origin, destination });
    return {
      distance_km: 0,
      duration_min: 0,
      est_price_cents: PRICING_CONSTANTS.MINIMUM_FARE_CENTS,
      breakdown: {
        baseFare: PRICING_CONSTANTS.BASE_FARE_CENTS,
        distanceFare: 0,
        timeFare: 0,
        dynamicMultiplier: 1.0,
        appliedMultiplier: 'Standard',
      }
    };
  }

  try {
    // Import getRouteInfo dynamically to avoid circular dependencies
    const { getRouteInfo } = await import('./location');
    
    const routeInfo = await getRouteInfo(origin, destination);
    
    let distanceKm: number;
    let durationMin: number;
    
    if (routeInfo) {
      distanceKm = routeInfo.distance;
      durationMin = routeInfo.duration;
    } else {
      distanceKm = calculateDistance(origin, destination);
      durationMin = estimateTravelTime(distanceKm, options);
    }
    
    const estimate = calculatePrice(distanceKm, durationMin, options);
    const multiplier = calculateDynamicMultiplier(options.timeOfDay, options.surgeMultiplier);
    
    return {
      ...estimate,
      breakdown: {
        baseFare: PRICING_CONSTANTS.BASE_FARE_CENTS,
        distanceFare: Math.round(distanceKm * PRICING_CONSTANTS.RATE_PER_KM_CENTS),
        timeFare: Math.round(durationMin * PRICING_CONSTANTS.RATE_PER_MIN_CENTS),
        dynamicMultiplier: multiplier,
        appliedMultiplier: multiplier > 1 ? `${(multiplier * 100 - 100).toFixed(0)}%` : 'Standard',
      }
    };
  } catch (error) {
    console.error('Error in getPricingBreakdown:', error);
    // Fallback to basic calculation
    const distanceKm = calculateDistance(origin, destination);
    const durationMin = estimateTravelTime(distanceKm, options);
    const estimate = calculatePrice(distanceKm, durationMin, options);
    const multiplier = calculateDynamicMultiplier(options.timeOfDay, options.surgeMultiplier);
    
    return {
      ...estimate,
      breakdown: {
        baseFare: PRICING_CONSTANTS.BASE_FARE_CENTS,
        distanceFare: Math.round(distanceKm * PRICING_CONSTANTS.RATE_PER_KM_CENTS),
        timeFare: Math.round(durationMin * PRICING_CONSTANTS.RATE_PER_MIN_CENTS),
        dynamicMultiplier: multiplier,
        appliedMultiplier: multiplier > 1 ? `${(multiplier * 100 - 100).toFixed(0)}%` : 'Standard',
      }
    };
  }
};
