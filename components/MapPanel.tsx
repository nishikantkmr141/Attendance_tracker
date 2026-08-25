import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { radius, useTheme } from '../lib/theme';
import { prettyDistance } from '../lib/utils';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  tone?: 'primary' | 'success' | 'warn' | 'danger' | 'neutral';
  icon?: keyof typeof Ionicons.glyphMap;
  sub?: string;
}

export interface MapCircle {
  lat: number;
  lng: number;
  radius: number;
  label?: string;
}

/**
 * Lightweight vector map canvas. Coordinates are projected with an equirect
 * approximation which is accurate at city scale, so distances, geofence radii
 * and travelled routes are rendered to true relative scale.
 */
export function MapPanel({
  markers,
  circles = [],
  route = [],
  height = 260,
  selectedId,
  onSelect,
}: {
  markers: MapMarker[];
  circles?: MapCircle[];
  route?: { lat: number; lng: number }[];
  height?: number;
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const c = useTheme();
  const [w, setW] = useState(320);

  const toneColors: Record<string, string> = {
    primary: c.primary,
    success: c.success,
    warn: c.warn,
    danger: c.danger,
    neutral: c.faint,
  };

  const proj = useMemo(() => {
    const pts = [
      ...markers.map((m) => ({ lat: m.lat, lng: m.lng, r: 0 })),
      ...route.map((r) => ({ lat: r.lat, lng: r.lng, r: 0 })),
      ...circles.map((cc) => ({ lat: cc.lat, lng: cc.lng, r: cc.radius })),
    ];
    if (!pts.length) pts.push({ lat: 12.9784, lng: 77.6408, r: 300 });

    const latRef = pts.reduce((s, p) => s + p.lat, 0) / pts.length;
    const mPerLat = 111320;
    const mPerLng = 111320 * Math.cos((latRef * Math.PI) / 180);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    pts.forEach((p) => {
      const x = p.lng * mPerLng;
      const y = -p.lat * mPerLat;
      minX = Math.min(minX, x - p.r);
      maxX = Math.max(maxX, x + p.r);
      minY = Math.min(minY, y - p.r);
      maxY = Math.max(maxY, y + p.r);
    });

    let spanX = Math.max(maxX - minX, 220);
    let spanY = Math.max(maxY - minY, 220);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const boxAspect = w / height;
    if (spanX / spanY < boxAspect) spanX = spanY * boxAspect;
    else spanY = spanX / boxAspect;
    const padF = 1.22;
    spanX *= padF;
    spanY *= padF;

    const scale = w / spanX;
    const project = (lat: number, lng: number) => ({
      x: (lng * mPerLng - (cx - spanX / 2)) * scale,
      y: (-lat * mPerLat - (cy - spanY / 2)) * scale,
    });
    return { project, scale, spanX };
  }, [markers, circles, route, w, height]);

  const routePts = route.map((r) => proj.project(r.lat, r.lng));
  const gridStep = 48;
  const gridLines: React.ReactNode[] = [];
  for (let x = gridStep; x < w; x += gridStep)
    gridLines.push(<Line key={`v${x}`} x1={x} y1={0} x2={x} y2={height} stroke={c.border} strokeWidth={1} opacity={0.55} />);
  for (let y = gridStep; y < height; y += gridStep)
    gridLines.push(<Line key={`h${y}`} x1={0} y1={y} x2={w} y2={y} stroke={c.border} strokeWidth={1} opacity={0.55} />);

  // scale bar
  const barMeters = (() => {
    const target = proj.spanX / 4;
    const steps = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
    return steps.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a), steps[0]);
  })();
  const barPx = barMeters * proj.scale;

  return (
    <View
      onLayout={(e) => setW(Math.max(200, e.nativeEvent.layout.width))}
      style={{
        height,
        borderRadius: radius.lg,
        overflow: 'hidden',
        backgroundColor: c.dark ? '#0A1424' : '#EAF0F8',
        borderWidth: 1,
        borderColor: c.border,
      }}>
      <Svg width={w} height={height}>
        <Rect x={0} y={0} width={w} height={height} fill={c.dark ? '#0A1424' : '#EAF0F8'} />
        <G>{gridLines}</G>

        {/* decorative arterial roads */}
        <Line x1={0} y1={height * 0.68} x2={w} y2={height * 0.36} stroke={c.dark ? '#16233A' : '#DCE5F1'} strokeWidth={9} strokeLinecap="round" />
        <Line x1={w * 0.24} y1={0} x2={w * 0.62} y2={height} stroke={c.dark ? '#16233A' : '#DCE5F1'} strokeWidth={7} strokeLinecap="round" />
        <Line x1={w * 0.78} y1={0} x2={w * 0.52} y2={height} stroke={c.dark ? '#16233A' : '#DCE5F1'} strokeWidth={5} strokeLinecap="round" />

        {circles.map((cc, i) => {
          const p = proj.project(cc.lat, cc.lng);
          return (
            <G key={`c${i}`}>
              <Circle cx={p.x} cy={p.y} r={Math.max(6, cc.radius * proj.scale)} fill={c.primary} fillOpacity={0.12} stroke={c.primary} strokeWidth={1.5} strokeDasharray="6 5" />
              <Circle cx={p.x} cy={p.y} r={4} fill={c.primary} />
            </G>
          );
        })}

        {routePts.length > 1 ? (
          <>
            <Polyline
              points={routePts.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={c.accent}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.9}
            />
            {routePts.map((p, i) => (
              <Circle key={`r${i}`} cx={p.x} cy={p.y} r={2.6} fill={c.accent} opacity={0.8} />
            ))}
          </>
        ) : null}

        {markers.map((m) => {
          const p = proj.project(m.lat, m.lng);
          const col = toneColors[m.tone || 'primary'];
          const sel = m.id === selectedId;
          return (
            <G key={m.id}>
              {sel ? <Circle cx={p.x} cy={p.y} r={19} fill={col} fillOpacity={0.18} /> : null}
              <Circle cx={p.x} cy={p.y} r={sel ? 10 : 8} fill={col} stroke={c.dark ? '#0A1424' : '#FFFFFF'} strokeWidth={2.5} />
              <SvgText
                x={p.x}
                y={p.y - 15}
                fontSize={10.5}
                fontWeight="700"
                fill={c.text}
                textAnchor="middle">
                {m.label.length > 18 ? `${m.label.slice(0, 17)}\u2026` : m.label}
              </SvgText>
            </G>
          );
        })}

        <Line x1={12} y1={height - 16} x2={12 + Math.min(barPx, w - 40)} y2={height - 16} stroke={c.sub} strokeWidth={2} />
        <Line x1={12} y1={height - 20} x2={12} y2={height - 12} stroke={c.sub} strokeWidth={2} />
        <Line x1={12 + Math.min(barPx, w - 40)} y1={height - 20} x2={12 + Math.min(barPx, w - 40)} y2={height - 12} stroke={c.sub} strokeWidth={2} />
        <SvgText x={16} y={height - 22} fontSize={9.5} fill={c.sub}>
          {prettyDistance(barMeters)}
        </SvgText>
      </Svg>

      {onSelect ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0 }} pointerEvents="box-none">
          {markers.map((m) => {
            const p = proj.project(m.lat, m.lng);
            return (
              <Pressable
                key={`t${m.id}`}
                onPress={() => onSelect(m.id)}
                style={{ position: 'absolute', left: p.x - 18, top: p.y - 18, width: 36, height: 36, borderRadius: 18 }}
              />
            );
          })}
        </View>
      ) : null}

      <View
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          backgroundColor: c.card,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: c.border,
          paddingHorizontal: 8,
          paddingVertical: 5,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
        }}>
        <Ionicons name="navigate" size={12} color={c.primary} />
        <Text style={{ color: c.sub, fontSize: 10.5, fontWeight: '700' }}>Live map</Text>
      </View>
    </View>
  );
}
