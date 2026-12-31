import { useState } from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { wholeWordSize } from './whole-words';

/** iOS Bold Text draws a semibold heading heavier than the bold it is measured in, by up to 5%. */
const BOLD_TEXT_ROOM = 0.95;

interface Props extends Pick<TextProps, 'accessibilityRole'> {
  children: string;
  /** Size in points, with the text size setting already applied. */
  size: number;
  letterSpacing?: number;
  uppercase?: boolean;
  style: StyleProp<TextStyle>;
}

/** Text that wraps between words only. It shrinks when a word is wider than its line. */
export function WholeWordText({ children, size, letterSpacing = 0, uppercase = false, style, accessibilityRole }: Props) {
  const [lineWidth, setLineWidth] = useState(Infinity);
  const drawn = uppercase ? children.toUpperCase() : children;
  return (
    <Text
      accessibilityRole={accessibilityRole}
      allowFontScaling={false}
      onLayout={({ nativeEvent }) => setLineWidth(nativeEvent.layout.width)}
      style={[style, {
        fontSize: wholeWordSize(drawn, size, lineWidth * BOLD_TEXT_ROOM, letterSpacing), letterSpacing,
        textTransform: uppercase ? 'uppercase' : 'none',
      }]}
    >
      {children}
    </Text>
  );
}
