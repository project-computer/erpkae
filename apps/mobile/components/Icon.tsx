import type { ComponentType } from 'react';
import { AddIcon } from '@solar-icons/react-native/linear/add';
import { AltArrowRightIcon } from '@solar-icons/react-native/linear/alt-arrow-right';
import { BoxIcon } from '@solar-icons/react-native/linear/box';
import { BuildingsIcon } from '@solar-icons/react-native/linear/buildings';
import { Buildings2Icon } from '@solar-icons/react-native/linear/buildings-2';
import { CartCheckIcon } from '@solar-icons/react-native/linear/cart-check';
import { CartLargeIcon } from '@solar-icons/react-native/linear/cart-large';
import { Chart2Icon } from '@solar-icons/react-native/linear/chart-2';
import { ChartSquareIcon } from '@solar-icons/react-native/linear/chart-square';
import { CheckIcon } from '@solar-icons/react-native/linear/check';
import { CheckCircleIcon } from '@solar-icons/react-native/linear/check-circle';
import { ClipboardListIcon } from '@solar-icons/react-native/linear/clipboard-list';
import { CloseIcon } from '@solar-icons/react-native/linear/close';
import { DangerTriangleIcon } from '@solar-icons/react-native/linear/danger-triangle';
import { DocumentTextIcon } from '@solar-icons/react-native/linear/document-text';
import { InboxLineIcon } from '@solar-icons/react-native/linear/inbox-line';
import { InfoCircleIcon } from '@solar-icons/react-native/linear/info-circle';
import { MinusIcon } from '@solar-icons/react-native/linear/minus';
import { MonitorIcon } from '@solar-icons/react-native/linear/monitor';
import { MoonIcon } from '@solar-icons/react-native/linear/moon';
import { ShieldCheckIcon } from '@solar-icons/react-native/linear/shield-check';
import { SunIcon } from '@solar-icons/react-native/linear/sun';
import { TagPriceIcon } from '@solar-icons/react-native/linear/tag-price';
import { TransferHorizontalIcon } from '@solar-icons/react-native/linear/transfer-horizontal';
import { WalletMoneyIcon } from '@solar-icons/react-native/linear/wallet-money';
import { WidgetIcon } from '@solar-icons/react-native/linear/widget';

type SolarIcon = ComponentType<{
  color?: string;
  size?: number;
  strokeWidth?: number | string;
}>;

/**
 * One semantic icon set for the whole app, backed by Solar's linear icons
 * (the same family the md mobile app uses). Screens ask for roles such as
 * `cart` or `overview`, never library-specific names.
 */
const ICONS = {
  add: AddIcon,
  alert: DangerTriangleIcon,
  arrowRight: AltArrowRightIcon,
  box: BoxIcon,
  brand: Buildings2Icon,
  cart: CartLargeIcon,
  cartCheck: CartCheckIcon,
  catalog: TagPriceIcon,
  chart: ChartSquareIcon,
  check: CheckIcon,
  checkCircle: CheckCircleIcon,
  clipboard: ClipboardListIcon,
  close: CloseIcon,
  document: DocumentTextIcon,
  inbox: InboxLineIcon,
  info: InfoCircleIcon,
  minus: MinusIcon,
  monitor: MonitorIcon,
  moon: MoonIcon,
  overview: WidgetIcon,
  progress: Chart2Icon,
  shield: ShieldCheckIcon,
  site: BuildingsIcon,
  sun: SunIcon,
  transfer: TransferHorizontalIcon,
  wallet: WalletMoneyIcon,
} as const satisfies Record<string, SolarIcon>;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 20, color, strokeWidth = 1.7 }: Props) {
  const Glyph = ICONS[name];
  return <Glyph size={size} color={color} strokeWidth={strokeWidth} />;
}
