import type { SVGProps } from "react";
import {
  ChartIcon,
  CheckIcon,
  GroupIcon,
  HomeIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  TransferIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/icons";
import type { IllustrationName } from "@/lib/illustrations";
import { resolveIllustrationName } from "@/lib/illustrations";
import { cn } from "@/lib/cn";

type IconComponent = (props: SVGProps<SVGSVGElement>) => React.JSX.Element;

const semanticIcons: Partial<Record<IllustrationName, IconComponent>> = {
  food: ReceiptIcon, groceries: WalletIcon, transport: TransferIcon, shopping: WalletIcon,
  bills: ReceiptIcon, rent: HomeIcon, health: PlusIcon, entertainment: ChartIcon,
  education: ReceiptIcon, travel: TransferIcon, other: WalletIcon, coffee: WalletIcon,
  pizza: ReceiptIcon, fuel: WalletIcon, bus: TransferIcon, utilities: PlusIcon,
  phone: WalletIcon, gifts: PlusIcon, work: WalletIcon, fitness: PlusIcon,
  pets: UsersIcon, clothing: WalletIcon, gaming: ChartIcon, "personal-care": PlusIcon,
  beauty: PlusIcon, card: WalletIcon, school: ReceiptIcon, cleaning: CheckIcon,
  charity: CheckIcon, cash: WalletIcon, savings: ChartIcon, money: WalletIcon,
  coin: WalletIcon, atm: WalletIcon, group: UsersIcon, "group-add": GroupIcon,
  person: UsersIcon, search: SearchIcon, "not-found": SearchIcon, report: ChartIcon,
  offline: TransferIcon, install: PlusIcon, installed: CheckIcon, warning: CheckIcon,
  edit: ReceiptIcon, success: CheckIcon,
};

export interface IllustrationProps extends SVGProps<SVGSVGElement> {
  name: string;
  size?: number | string;
}

/** Semantic, monochrome stroke icon; legacy stored emoji keys are normalized to semantic names. */
export function Illustration({ name, size = 24, className, ...props }: IllustrationProps) {
  const Icon = semanticIcons[resolveIllustrationName(name)] ?? ReceiptIcon;
  return <Icon width={size} height={size} className={cn("inline-block shrink-0", className)} aria-hidden="true" {...props} />;
}

