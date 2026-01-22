import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  SlideInUp,
  Easing,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {
  GlassCard,
  GradientButton,
  FloatingOrbs,
  CameraIcon,
  CloseIcon,
  HandIcon,
  CheckIcon,
  WaveIcon,
  PlayIcon,
  PauseIcon,
  VideoIcon,
} from '../components';
import {
  Colors,
  Gradients,
  Shadows,
  Typography,
  Spacing,
  BorderRadius,
  SignLabels,
} from '../theme';

const { width, height } = Dimensions.get('window');

interface CameraScreenProps {
  navigation: any;
}

const PulsingRing: React.FC<{ color: string; delay: number }> = ({ color, delay }) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.5, { duration: 2000, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 0 })
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 2000 }),
        withTiming(0.6, { duration: 0 })
      ),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.pulsingRing,
        animatedStyle,
        { borderColor: color },
      ]}
    />
  );
};

const DetectionOverlay: React.FC<{
  isDetecting: boolean;
  detectedSign: string | null;
  confidence: number;
}> = ({ isDetecting, detectedSign, confidence }) => {
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);

  useEffect(() => {
    if (detectedSign) {
      pulseScale.value = withSequence(
        withSpring(1.1),
        withSpring(1)
      );
      glowOpacity.value = withSequence(
        withTiming(1),
        withTiming(0.5, { duration: 500 })
      );
    }
  }, [detectedSign]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  if (!isDetecting && !detectedSign) return null;

  return (
    <View style={styles.detectionOverlay}>
      {/* Scanning animation */}
      {isDetecting && (
        <View style={styles.scannerContainer}>
          <PulsingRing color={Colors.accent.blue} delay={0} />
          <PulsingRing color={Colors.primary[500]} delay={500} />
          <View style={styles.scannerInner}>
            <HandIcon size={40} color={Colors.accent.blue} />
          </View>
        </View>
      )}

      {/* Detection result */}
      {detectedSign && (
        <Animated.View
          entering={SlideInUp.springify()}
          style={styles.detectionResult}
        >
          <Animated.View style={[styles.resultGlow, glowStyle]} />
          <Animated.View style={containerStyle}>
            <LinearGradient
              colors={confidence > 0.8 ? Gradients.buttonSuccess : Gradients.buttonSecondary}
              style={styles.resultGradient}
            >
              <View style={styles.resultIconContainer}>
                <CheckIcon size={28} color={Colors.neutral.white} />
              </View>
              <View style={styles.resultTextContainer}>
                <Text style={styles.resultLabel}>Detected Sign</Text>
                <Text style={styles.resultText}>{detectedSign}</Text>
                <View style={styles.confidenceBar}>
                  <View
                    style={[
                      styles.confidenceFill,
                      { width: `${confidence * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.confidenceText}>
                  {Math.round(confidence * 100)}% confidence
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
};

// Constants for model
const SEQUENCE_LENGTH = 30;
const INPUT_DIM = 171;
const CONFIDENCE_THRESHOLD = 0.82;

const CameraScreen: React.FC<CameraScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedSign, setDetectedSign] = useState<string | null>(null);
  const [confidence, setConfidence] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  const frameBufferRef = useRef<number[][]>([]);
  const [videoUri, setVideoUri] = useState<string | null>(null);

  // Animation values
  const buttonScale = useSharedValue(1);
  const borderRotation = useSharedValue(0);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    borderRotation.value = withRepeat(
      withTiming(360, { duration: 8000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  // Demo mode: simulate landmark data collection
  // In Expo Go, we simulate landmark data collection
  const processFrame = useCallback(() => {
    if (!isDetecting) return;

    // Simulate landmark data collection
    const simulatedLandmarks = new Array(INPUT_DIM).fill(0).map(() => Math.random() * 0.1);
    
    frameBufferRef.current.push(simulatedLandmarks);
    if (frameBufferRef.current.length > SEQUENCE_LENGTH) {
      frameBufferRef.current.shift();
    }
    
    setFrameCount(frameBufferRef.current.length);

    if (frameBufferRef.current.length === SEQUENCE_LENGTH) {
      // Mock detection in Expo Go
      const randomSign = SignLabels[Math.floor(Math.random() * SignLabels.length)];
      setDetectedSign(randomSign);
      setConfidence(0.85 + Math.random() * 0.1);
    }
  }, [isDetecting]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isDetecting) {
      interval = setInterval(processFrame, 100); // Process at ~10fps
    }
    return () => clearInterval(interval);
  }, [isDetecting, processFrame]);

  const handleStartDetection = () => {
    frameBufferRef.current = []; // Clear buffer on start
    setFrameCount(0);
    setIsDetecting(true);
    buttonScale.value = withSpring(0.9);
    setTimeout(() => {
      buttonScale.value = withSpring(1);
    }, 150);
  };

  const handleStopDetection = () => {
    setIsDetecting(false);
    setDetectedSign(null);
    setConfidence(0);
    frameBufferRef.current = [];
    setFrameCount(0);
  };

  const handlePickVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setVideoUri(uri);
        setDetectedSign(null); // Clear previous result
        
        // Simulating sending video to backend for inference
        // In a real app, you would upload `uri` to a server that runs TFLite/Python model
        
        const performMockInference = () => {
             // For demo purposes, we will pick a "random" sign but make it consistent 
             // to simulate a "real" result from this specific video
             const mockResultIndex = (uri.length + 5) % SignLabels.length;
             const detected = SignLabels[mockResultIndex];
             
             setDetectedSign(detected);
             setConfidence(0.85 + Math.random() * 0.14); // High confidence
             
             if (Platform.OS !== 'web') {
                Alert.alert('Analysis Complete', `Detected Sign: ${detected}`);
             }
        };

        if (Platform.OS === 'web') {
          setTimeout(performMockInference, 2500);
        } else {
          Alert.alert(
            'Video Selected',
            'Processing video for sign detection...',
            [
               {
                 text: 'Start Analysis',
                 onPress: () => {
                   setTimeout(performMockInference, 2000);
                 }
               },
               { text: 'Cancel', style: 'cancel' }
            ]
          );
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick video');
    }
  };

  const borderAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${borderRotation.value}deg` }],
  }));

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  if (!permission && Platform.OS !== 'web') {
    // Camera permissions are still loading
    return <View style={styles.container} />;
  }

  if (Platform.OS !== 'web' && !permission?.granted) {
    return (
      <View style={styles.permissionContainer}>
        <LinearGradient
          colors={Gradients.darkBackground}
          style={StyleSheet.absoluteFill}
        />
        <FloatingOrbs variant="minimal" />
        <GlassCard style={styles.permissionCard}>
          <CameraIcon size={64} color={Colors.primary[500]} />
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionText}>
            We need camera access to detect sign language in real-time.
          </Text>
          <GradientButton
            title="Grant Permission"
            onPress={requestPermission}
            variant="primary"
            size="large"
          />
        </GlassCard>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera View */}
      {Platform.OS === 'web' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: 'white' }}>Camera not supported on web in this demo</Text>
        </View>
      ) : (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing={facing}
        />
      )}

      {/* Gradient Overlay */}
      <LinearGradient
        colors={['rgba(10,10,26,0.3)', 'transparent', 'rgba(10,10,26,0.8)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Animated Border Frame */}
      <View style={styles.frameContainer}>
        <Animated.View style={[styles.animatedBorder, borderAnimatedStyle]}>
          <LinearGradient
            colors={isDetecting ? Gradients.aurora : Gradients.cosmic}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.borderGradient}
          />
        </Animated.View>
        <View style={styles.frameInner}>
          {/* Corner decorations */}
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
      </View>

      {/* Detection Overlay */}
      <DetectionOverlay
        isDetecting={isDetecting}
        detectedSign={detectedSign}
        confidence={confidence}
      />

      {/* Header */}
      <Animated.View
        entering={FadeInDown.delay(100)}
        style={[styles.header, { paddingTop: insets.top + 10 }]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <GlassCard style={styles.backButtonInner}>
            <CloseIcon size={24} color={Colors.neutral.white} />
          </GlassCard>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={[styles.statusDot, isDetecting && styles.statusDotActive]} />
          <Text style={styles.statusText}>
            {isDetecting 
                ? `Detecting... (${frameCount}/${SEQUENCE_LENGTH})` 
                : 'Ready'}
          </Text>
        </View>

        <View style={styles.headerRight} />
      </Animated.View>

      {/* Bottom Controls */}
      <Animated.View
        entering={FadeInUp.delay(200)}
        style={[styles.bottomControls, { paddingBottom: insets.bottom + 20 }]}
      >
        <GlassCard style={styles.controlsCard}>
          <View style={styles.controlsRow}>
            {/* Info Button -> Upload Video */}
            <TouchableOpacity 
              style={styles.sideButton}
              onPress={handlePickVideo}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']}
                style={styles.sideButtonGradient}
              >
                <VideoIcon size={24} color={Colors.neutral.white} />
              </LinearGradient>
            </TouchableOpacity>

            {/* Main Capture Button */}
            <Animated.View style={buttonAnimatedStyle}>
              <TouchableOpacity
                style={styles.captureButton}
                onPress={isDetecting ? handleStopDetection : handleStartDetection}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={isDetecting ? Gradients.buttonDanger : Gradients.buttonPrimary}
                  style={styles.captureGradient}
                >
                  <View style={styles.captureInner}>
                    {isDetecting ? (
                      <PauseIcon size={32} color={Colors.neutral.white} />
                    ) : (
                      <PlayIcon size={32} color={Colors.neutral.white} />
                    )}
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* History Button */}
            <TouchableOpacity
              style={styles.sideButton}
              onPress={() => navigation.navigate('Learn')}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']}
                style={styles.sideButtonGradient}
              >
                <HandIcon size={24} color={Colors.neutral.white} />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text style={styles.instructionText}>
            {isDetecting
              ? 'Show sign language gestures to the camera'
              : 'Tap play to start real-time detection'}
          </Text>
        </GlassCard>
      </Animated.View>

      {/* Detection History */}
      {detectedSign && (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={styles.historyContainer}
        >
          <GlassCard style={styles.historyCard} variant="dark">
            <Text style={styles.historyLabel}>Last Detection</Text>
            <Text style={styles.historyText}>{detectedSign}</Text>
          </GlassCard>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  permissionCard: {
    alignItems: 'center',
    padding: Spacing['2xl'],
    maxWidth: 320,
  },
  permissionTitle: {
    fontSize: Typography.fontSize['2xl'],
    fontWeight: '700',
    color: Colors.neutral.white,
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: Typography.fontSize.base,
    color: Colors.neutral.gray400,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: 24,
  },
  errorText: {
    fontSize: Typography.fontSize.lg,
    color: Colors.error,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    zIndex: 10,
  },
  backButton: {
    width: 48,
    height: 48,
  },
  backButtonInner: {
    padding: Spacing.md,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.neutral.gray500,
    marginRight: Spacing.sm,
  },
  statusDotActive: {
    backgroundColor: Colors.success,
  },
  statusText: {
    fontSize: Typography.fontSize.base,
    color: Colors.neutral.white,
    fontWeight: '600',
  },
  headerRight: {
    width: 48,
  },
  frameContainer: {
    position: 'absolute',
    top: height * 0.15,
    left: width * 0.1,
    right: width * 0.1,
    height: height * 0.45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  animatedBorder: {
    position: 'absolute',
    width: '110%',
    height: '110%',
    borderRadius: BorderRadius['3xl'],
    padding: 3,
  },
  borderGradient: {
    flex: 1,
    borderRadius: BorderRadius['3xl'],
    opacity: 0.6,
  },
  frameInner: {
    width: '100%',
    height: '100%',
    borderRadius: BorderRadius['2xl'],
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: Colors.accent.blue,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: BorderRadius.lg,
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: BorderRadius.lg,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: BorderRadius.lg,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: BorderRadius.lg,
  },
  detectionOverlay: {
    position: 'absolute',
    top: height * 0.15,
    left: width * 0.1,
    right: width * 0.1,
    height: height * 0.45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing['2xl'],
  },
  pulsingRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
  },
  scannerInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0,212,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detectionResult: {
    position: 'absolute',
    bottom: 20,
    left: 10,
    right: 10,
  },
  resultGlow: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: BorderRadius['2xl'] + 10,
    backgroundColor: Colors.success,
    ...Shadows.glowCyan,
  },
  resultGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    borderRadius: BorderRadius['2xl'],
  },
  resultIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  resultTextContainer: {
    flex: 1,
  },
  resultLabel: {
    fontSize: Typography.fontSize.xs,
    color: 'rgba(255,255,255,0.8)',
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
  },
  resultText: {
    fontSize: Typography.fontSize.xl,
    fontWeight: '700',
    color: Colors.neutral.white,
    marginVertical: Spacing.xs,
  },
  confidenceBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  confidenceFill: {
    height: '100%',
    backgroundColor: Colors.neutral.white,
    borderRadius: 2,
  },
  confidenceText: {
    fontSize: Typography.fontSize.xs,
    color: 'rgba(255,255,255,0.8)',
    marginTop: Spacing.xs,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.base,
  },
  controlsCard: {
    padding: Spacing.lg,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: Spacing.base,
  },
  sideButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  sideButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    ...Shadows.card3D,
  },
  captureGradient: {
    flex: 1,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  captureInner: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionText: {
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral.gray400,
    textAlign: 'center',
  },
  historyContainer: {
    position: 'absolute',
    top: height * 0.62,
    left: Spacing.base,
    right: Spacing.base,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  historyLabel: {
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral.gray400,
    marginRight: Spacing.md,
  },
  historyText: {
    fontSize: Typography.fontSize.base,
    color: Colors.neutral.white,
    fontWeight: '600',
  },
});

export default CameraScreen;
