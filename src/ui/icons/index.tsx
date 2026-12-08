import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconProps = {
  size?: number;
  color: string;
  strokeWidth?: number;
};

const Base = ({
  size = 22,
  children,
}: {
  size?: number;
  children: React.ReactNode;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {children}
  </Svg>
);

const stroke = (color: string, strokeWidth = 1.7) => ({
  stroke: color,
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const MenuIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M4 7h16M4 12h11M4 17h16" {...stroke(color, strokeWidth)} />
  </Base>
);

export const PlusIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 5v14M5 12h14" {...stroke(color, strokeWidth)} />
  </Base>
);

/** Header "start a new chat": a pencil on a page, so + is free to mean attach. */
export const ComposeIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M4 20h4l10-10-4-4L4 16v4Z" {...stroke(color, strokeWidth)} />
    <Path d="M14.5 5.5 18.5 9.5" {...stroke(color, strokeWidth)} />
  </Base>
);

export const ImageIcon = ({ size = 22, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Rect x={3} y={5} width={18} height={14} rx={3} {...stroke(color, strokeWidth ?? 1.6)} />
    <Circle cx={9} cy={10} r={1.6} {...stroke(color, strokeWidth ?? 1.6)} />
    <Path d="M4 17l4.5-4.5a2 2 0 0 1 2.8 0L20 19" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const CameraIcon = ({ size = 22, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M4 8.5h2.6l1.2-2h8.4l1.2 2H20a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5Z" {...stroke(color, strokeWidth ?? 1.6)} />
    <Circle cx={12} cy={13.5} r={3.2} {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const FileIcon = ({ size = 22, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" {...stroke(color, strokeWidth ?? 1.6)} />
    <Path d="M14 3v5h5" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const CloseIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...stroke(color, strokeWidth ?? 2)} />
  </Base>
);

export const CheckIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M5 12.5l4.5 4.5L19 7.5" {...stroke(color, strokeWidth ?? 2.2)} />
  </Base>
);

export const SendIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 19V6M6 12l6-6 6 6" {...stroke(color, strokeWidth ?? 2)} />
  </Base>
);

export const StopIcon = ({ size = 22, color }: IconProps) => (
  <Base size={size}>
    <Rect x={7.5} y={7.5} width={9} height={9} rx={2} fill={color} />
  </Base>
);

export const SearchIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Circle cx={11} cy={11} r={6.25} {...stroke(color, strokeWidth)} />
    <Path d="M15.8 15.8 20 20" {...stroke(color, strokeWidth)} />
  </Base>
);

export const CopyIcon = ({ size = 16, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Rect x={9} y={9} width={11} height={11} rx={2.5} {...stroke(color, strokeWidth ?? 1.6)} />
    <Path d="M15 6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const RetryIcon = ({ size = 16, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M20 12a8 8 0 1 1-2.6-5.9" {...stroke(color, strokeWidth ?? 1.6)} />
    <Path d="M20 4v4h-4" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const TrashIcon = ({ size = 20, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M4 7h16M9 7V5h6v2M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.5 7" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const PinIcon = ({ size = 20, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 15v6M8 4h8l-1 7 2.5 2.5h-11L9 11 8 4Z" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const ChevronDownIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M6 10l6 6 6-6" {...stroke(color, strokeWidth)} />
  </Base>
);

export const ChevronRightIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M9 6l6 6-6 6" {...stroke(color, strokeWidth)} />
  </Base>
);

export const SettingsIcon = ({ size = 20, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Circle cx={12} cy={12} r={3} {...stroke(color, strokeWidth ?? 1.6)} />
    <Path d="M12 3v2.2M12 18.8V21M4.2 7.5l1.9 1.1M17.9 15.4l1.9 1.1M4.2 16.5l1.9-1.1M17.9 8.6l1.9-1.1" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

/** The wordmark glyph: a four-point star for Vega. Used in the empty state and drawer. */
export const VegaMarkIcon = ({ size = 28, color }: IconProps) => (
  <Base size={size}>
    <Path
      d="M12 2.5l2.1 6.2a3 3 0 0 0 1.9 1.9l6.2 2.1-6.2 2.1a3 3 0 0 0-1.9 1.9L12 22.9l-2.1-6.2a3 3 0 0 0-1.9-1.9L1.8 12.7 8 10.6a3 3 0 0 0 1.9-1.9L12 2.5Z"
      fill={color}
    />
  </Base>
);

export const FolderIcon = ({ size = 20, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path
      d="M3 7.5A1.5 1.5 0 0 1 4.5 6h3.8a1.5 1.5 0 0 1 1.2.6l1 1.4h8A1.5 1.5 0 0 1 20 9.5v8A1.5 1.5 0 0 1 18.5 19h-14A1.5 1.5 0 0 1 3 17.5v-10Z"
      {...stroke(color, strokeWidth)}
    />
  </Base>
);

/** A line splitting in two: a conversation branched off another. */
export const BranchIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M7 4v8.5A3.5 3.5 0 0 0 10.5 16H17" {...stroke(color, strokeWidth)} />
    <Circle cx={7} cy={4} r={2} {...stroke(color, strokeWidth)} />
    <Circle cx={7} cy={19} r={2} {...stroke(color, strokeWidth)} />
    <Circle cx={18} cy={16} r={2} {...stroke(color, strokeWidth)} />
  </Base>
);

export const SparkIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 4l1.3 3.9a2 2 0 0 0 1.3 1.3L18.5 10.5l-3.9 1.3a2 2 0 0 0-1.3 1.3L12 17l-1.3-3.9a2 2 0 0 0-1.3-1.3L5.5 10.5l3.9-1.3a2 2 0 0 0 1.3-1.3L12 4Z" {...stroke(color, strokeWidth)} />
    <Path d="M18.5 4.5v2M17.5 5.5h2" {...stroke(color, strokeWidth)} />
  </Base>
);

/** Open book: reading mode. */
export const BookIcon = ({ size = 20, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 7.2C10.4 6 8.4 5.4 5.6 5.4A1.6 1.6 0 0 0 4 7v10.2c2.8 0 5 .6 8 2 3-1.4 5.2-2 8-2V7a1.6 1.6 0 0 0-1.6-1.6c-2.8 0-4.8.6-6.4 1.8Z" {...stroke(color, strokeWidth)} />
    <Path d="M12 7.2v12" {...stroke(color, strokeWidth)} />
  </Base>
);

export const ShareIcon = ({ size = 20, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 15.5V4m0 0L8.5 7.5M12 4l3.5 3.5" {...stroke(color, strokeWidth)} />
    <Path d="M5.5 12.5v5A1.5 1.5 0 0 0 7 19h10a1.5 1.5 0 0 0 1.5-1.5v-5" {...stroke(color, strokeWidth)} />
  </Base>
);

/** Slash: the character that opens the prompt list. */
export const SlashIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M15.5 4.5l-7 15" {...stroke(color, strokeWidth)} />
  </Base>
);

export const InfoIcon = ({ size = 16, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Circle cx={12} cy={12} r={8.5} {...stroke(color, strokeWidth ?? 1.6)} />
    <Path d="M12 11v5.5M12 7.8v.4" {...stroke(color, strokeWidth ?? 1.6)} />
  </Base>
);

export const ScalesIcon = ({ size = 18, color, strokeWidth }: IconProps) => (
  <Base size={size}>
    <Path d="M12 4v16M6 8h12M4 8l-2 5a2.6 2.6 0 0 0 4 0L4 8ZM20 8l-2 5a2.6 2.6 0 0 0 4 0l-2-5Z" {...stroke(color, strokeWidth)} />
  </Base>
);

export const MoreIcon = ({ size = 16, color }: IconProps) => (
  <Base size={size}>
    <Circle cx={5.5} cy={12} r={1.6} fill={color} />
    <Circle cx={12} cy={12} r={1.6} fill={color} />
    <Circle cx={18.5} cy={12} r={1.6} fill={color} />
  </Base>
);
