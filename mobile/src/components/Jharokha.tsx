import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * A Jodhpur jharokha (carved balcony window) looking out on a blue-hour sky over the fort.
 * VCHUKI's answer to the airplane-window motif — it says "from Jodhpur" without a word.
 */
export function Jharokha({ width = 132 }: { width?: number }) {
  const h = width * 1.32;
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float]);

  const stars = [
    [38, 62, 0.9],
    [52, 48, 0.6],
    [70, 58, 1.1],
    [84, 72, 0.7],
    [46, 80, 0.6],
    [76, 44, 0.5],
    [62, 70, 0.5],
    [90, 56, 0.8],
  ];

  return (
    <Animated.View style={{ width, height: h, transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }}>
      <Svg width={width} height={h} viewBox="0 0 120 158">
        <Defs>
          <LinearGradient id="stone" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3A4380" />
            <Stop offset="1" stopColor="#141A45" />
          </LinearGradient>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0A1240" />
            <Stop offset="0.6" stopColor="#1F3A9A" />
            <Stop offset="1" stopColor="#5B7BE0" />
          </LinearGradient>
          <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#F3D47C" />
            <Stop offset="1" stopColor="#B88A2E" />
          </LinearGradient>
        </Defs>

        {/* chhatri dome + finial */}
        <Path d="M42 22 Q60 2 78 22 Z" fill="url(#stone)" stroke="url(#gold)" strokeWidth={1} />
        <Rect x={59} y={0} width={2} height={8} fill="url(#gold)" />
        <Rect x={34} y={21} width={52} height={5} rx={1} fill="url(#stone)" stroke="url(#gold)" strokeWidth={0.8} />

        {/* outer frame with cusped arch */}
        <Path
          d="M14 152 V70 Q14 58 22 52 Q26 40 38 36 Q46 26 60 26 Q74 26 82 36 Q94 40 98 52 Q106 58 106 70 V152 Z"
          fill="url(#stone)"
          stroke="url(#gold)"
          strokeWidth={1.4}
        />
        {/* window opening */}
        <Path
          d="M26 140 V74 Q26 64 32 60 Q35 50 44 47 Q50 39 60 39 Q70 39 76 47 Q85 50 88 60 Q94 64 94 74 V140 Z"
          fill="url(#sky)"
        />
        {/* moon + stars */}
        <Circle cx={74} cy={66} r={7} fill="#F6EBC8" />
        <Circle cx={77} cy={63.5} r={6.2} fill="#13246A" />
        {stars.map(([cx, cy, r], i) => (
          <Circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity={0.85} />
        ))}
        {/* fort skyline */}
        <G fill="#0B1033">
          <Path d="M26 140 V118 H32 V112 H36 V118 H44 V104 H48 V100 H52 V104 H58 V114 H66 V108 H70 V102 H74 V108 H80 V116 H86 V110 H90 V116 H94 V140 Z" />
        </G>
        {/* lattice sill */}
        <Rect x={20} y={138} width={80} height={8} fill="url(#stone)" stroke="url(#gold)" strokeWidth={0.8} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <Rect key={i} x={24 + i * 9.5} y={140} width={5} height={4} rx={1} fill="#0B1033" />
        ))}
        <Rect x={10} y={146} width={100} height={6} rx={1.5} fill="url(#gold)" />
      </Svg>
    </Animated.View>
  );
}
