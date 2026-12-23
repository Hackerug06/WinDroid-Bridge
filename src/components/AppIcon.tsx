import React from 'react';
import {
  Activity,
  BookOpen,
  Brush,
  Calculator,
  Camera,
  Clock,
  Cpu,
  Folder,
  Gamepad2,
  Globe,
  Music,
  Package,
  Plane,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  StickyNote,
  Terminal,
} from 'lucide-react';

interface AppIconProps {
  iconKey: string;
  accentColor: string;
  platform: 'windows' | 'android';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  iconDataUrl?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-4 h-4 rounded-[4px]', icon: 'w-3 h-3', badge: 'hidden' },
  sm: { box: 'w-7 h-7 rounded-lg', icon: 'w-4 h-4', badge: 'w-2 h-2 -right-0.5 -bottom-0.5' },
  md: { box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5', badge: 'w-2.5 h-2.5 -right-0.5 -bottom-0.5' },
  lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-6 h-6', badge: 'w-3 h-3 -right-0.5 -bottom-0.5' },
};

export const AppIcon: React.FC<AppIconProps> = ({
  iconKey,
  accentColor,
  platform,
  size = 'md',
  iconDataUrl,
}) => {
  const s = SIZE_MAP[size];

  const renderGlyph = () => {
    const cls = `${s.icon} text-white`;
    switch (iconKey) {
      case 'store':
        return <ShoppingBag className={cls} />;
      case 'cpu':
        return <Cpu className={cls} />;
      case 'folder':
        return <Folder className={cls} />;
      case 'terminal':
        return <Terminal className={cls} />;
      case 'activity':
        return <Activity className={cls} />;
      case 'settings':
        return <Settings className={cls} />;
      case 'book':
        return <BookOpen className={cls} />;
      case 'calculator':
        return <Calculator className={cls} />;
      case 'sticky-note':
        return <StickyNote className={cls} />;
      case 'gamepad':
        return <Gamepad2 className={cls} />;
      case 'clock':
        return <Clock className={cls} />;
      case 'brush':
        return <Brush className={cls} />;
      case 'music':
        return <Music className={cls} />;
      case 'camera':
        return <Camera className={cls} />;
      case 'plane':
        return <Plane className={cls} />;
      case 'sliders':
        return <SlidersHorizontal className={cls} />;
      case 'package':
        return <Package className={cls} />;
      case 'globe':
        return <Globe className={cls} />;
      default:
        return <Package className={cls} />;
    }
  };

  return (
    <div className="relative shrink-0 inline-flex items-center justify-center">
      {iconDataUrl ? (
        <img
          src={iconDataUrl}
          alt=""
          className={`${s.box} object-cover shadow-sm ring-1 ring-white/15 bg-slate-900`}
        />
      ) : (
        <div
          className={`${s.box} flex items-center justify-center shadow-sm ring-1 ring-white/15`}
          style={{ backgroundColor: accentColor }}
        >
          {renderGlyph()}
        </div>
      )}
      {platform === 'android' && size !== 'xs' && (
        <span
          aria-label="Android app"
          title="Android Subsystem app"
          className={`absolute ${s.badge} rounded-full bg-emerald-500 ring-2 ring-slate-900 dark:ring-slate-900`}
        />
      )}
    </div>
  );
};
