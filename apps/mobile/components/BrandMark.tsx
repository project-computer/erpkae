import React from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useAppTheme } from '../theme';

type Props = {
  size?: number;
  icon?: IconName;
  tone?: { bg: string; fg: string };
};

/** Rounded brand / role tile: a tinted square with the role glyph. */
export function BrandMark({ size = 40, icon = 'brand', tone }: Props) {
  const C = useAppTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.26),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone?.bg ?? C.primary,
      }}
    >
      <Icon
        name={icon}
        size={Math.round(size * 0.54)}
        color={tone?.fg ?? C.onPrimary}
        strokeWidth={1.8}
      />
    </View>
  );
}
