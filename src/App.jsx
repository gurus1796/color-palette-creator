import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Copy, 
  Check, 
  RefreshCw, 
  Sun, 
  Moon, 
  Zap, 
  Layout, 
  Palette, 
  ShieldCheck, 
  ArrowRight,
  Lock,
  Unlock,
  Settings2,
  ChevronRight,
  Sparkles,
  MousePointer2,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
  X,
  Plus,
  ExternalLink,
  Pipette,
  UploadCloud,
  ImagePlus,
  Bookmark,
  Trash2
} from 'lucide-react';

// --- Utility & Color Logic ---

const TRENDY_PALETTES = [
  { name: "Oceanic Depth", colors: ["#0f172a", "#38bdf8", "#818cf8", "#f1f5f9", "#fbbf24"] },
  { name: "Sunset Minimal", colors: ["#451a03", "#f97316", "#fbbf24", "#fff7ed", "#064e3b"] },
  { name: "Emerald Forest", colors: ["#064e3b", "#10b981", "#a7f3d0", "#f0fdf4", "#f43f5e"] },
  { name: "Cyber Punk", colors: ["#2e1065", "#d946ef", "#8b5cf6", "#fdf4ff", "#4ade80"] },
  { name: "Nordic Frost", colors: ["#1e293b", "#94a3b8", "#e2e8f0", "#f8fafc", "#f97316"] },
  { name: "Deep Amethyst", colors: ["#4c1d95", "#8b5cf6", "#ddd6fe", "#f5f3ff", "#facc15"] },
  { name: "Neon City", colors: ["#050505", "#ff007f", "#00f0ff", "#1a1a24", "#facc15"] },
  { name: "Earthy Boho", colors: ["#2c241b", "#a67c52", "#d4b895", "#f4ecd8", "#5c6f68"] },
  { name: "Retro Pop", colors: ["#2a363b", "#e84a5f", "#ff847c", "#fecea8", "#99b898"] },
  { name: "Pastel Dream", colors: ["#4a4e4d", "#0e9aa7", "#3da4ab", "#f6cd61", "#fe8a71"] },
  { name: "Midnight Gold", colors: ["#000000", "#14213d", "#fca311", "#e5e5e5", "#ffffff"] },
  { name: "Matcha Latte", colors: ["#1e392a", "#3cc47c", "#82e0aa", "#e9f7ef", "#111111"] },
];

const hexToRgb = (hex) => {
  if (!hex || typeof hex !== 'string') return { r: 0, g: 0, b: 0 };
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length !== 6) return { r: 0, g: 0, b: 0 };
  const r = parseInt(cleanHex.slice(0, 2), 16);
  const g = parseInt(cleanHex.slice(2, 4), 16);
  const b = parseInt(cleanHex.slice(4, 6), 16);
  return { r, g, b };
};

const rgbToHex = (r, g, b) => {
  const clamp = (n) => Math.min(255, Math.max(0, Math.round(n)));
  return "#" + [r, g, b].map(x => clamp(x).toString(16).padStart(2, '0')).join('');
};

const mixColors = (color1, color2, weight) => {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  const r = Math.round(c1.r * weight + c2.r * (1 - weight));
  const g = Math.round(c1.g * weight + c2.g * (1 - weight));
  const b = Math.round(c1.b * weight + c2.b * (1 - weight));
  return rgbToHex(r, g, b);
};

const adjustColor = (hex, amount) => {
  let { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + amount, g + amount, b + amount);
};

const getComplementary = (hex) => {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(255 - r, 255 - g, 255 - b);
};

// Generates 11 shades: 50, 100, 200... 950
const generateShades = (hex) => {
  if (!/^#[0-9A-F]{6}$/i.test(hex)) return Array(11).fill(hex);
  return [
    mixColors('#ffffff', hex, 0.9),  // 50
    mixColors('#ffffff', hex, 0.8),  // 100
    mixColors('#ffffff', hex, 0.6),  // 200
    mixColors('#ffffff', hex, 0.4),  // 300
    mixColors('#ffffff', hex, 0.2),  // 400
    hex,                             // 500 (Base)
    mixColors('#000000', hex, 0.2),  // 600
    mixColors('#000000', hex, 0.4),  // 700
    mixColors('#000000', hex, 0.6),  // 800
    mixColors('#000000', hex, 0.8),  // 900
    mixColors('#000000', hex, 0.9),  // 950
  ];
};

const getLuminance = (hex) => {
  if (!/^#[0-9A-F]{6}$/i.test(hex)) return 0;
  const { r, g, b } = hexToRgb(hex);
  const a = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
};

const getContrastRatio = (hex1, hex2) => {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

const getContrastLevel = (ratio) => {
  if (ratio >= 7) return { label: 'AAA', color: 'bg-green-500', text: 'Excellent' };
  if (ratio >= 4.5) return { label: 'AA', color: 'bg-emerald-500', text: 'Pass' };
  if (ratio >= 3) return { label: 'Large Text', color: 'bg-amber-500', text: 'Partial' };
  return { label: 'Fail', color: 'bg-red-500', text: 'Poor' };
};

const ensureContrast = (fgHex, bgHex, targetRatio = 4.5) => {
  let currentHex = fgHex;
  let ratio = getContrastRatio(currentHex, bgHex);
  let step = getLuminance(bgHex) > 0.5 ? -8 : 8; 
  let attempts = 0;
  
  while (ratio < targetRatio && attempts < 20) {
      currentHex = adjustColor(currentHex, step);
      ratio = getContrastRatio(currentHex, bgHex);
      attempts++;
  }
  return currentHex;
};

const getSmartMapping = (theme, p) => {
  const getBestContrastKey = (bgHex, keys, minRatio = 4.5, fallback = 'neutralDark') => {
    for (let key of keys) {
      if (getContrastRatio(bgHex, p[key]) >= minRatio) return key;
    }
    return fallback;
  };

  if (theme === 'dark') {
    const bgHex = p.neutralDark;
    const headingColor = getBestContrastKey(bgHex, ['highlight', 'accent', 'primary', 'secondary', 'neutralLight'], 4.5, 'neutralLight');
    const headingSecondary = getBestContrastKey(bgHex, ['accent', 'highlight', 'secondary', 'primary', 'neutralLight'].filter(k => k !== headingColor), 4.5, 'neutralLight');
    
    const bodyColor = getContrastRatio(bgHex, p.neutralLight) >= 4.5 ? 'neutralLight' : '#ffffff';
    
    const btnBgKey = 'highlight';
    const potentialHover = ['primary', 'accent', 'secondary', 'neutralLight'].filter(k => k !== btnBgKey);
    const btnHoverBgKey = potentialHover.find(k => getContrastRatio(bgHex, p[k]) >= 2.0) || 'neutralLight';

    const btnText = getContrastRatio(p[btnBgKey], '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
    const btnHoverText = getContrastRatio(p[btnHoverBgKey], '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
    
    return { 
      heroBg: 'neutralDark', heading: headingColor, headingHighlight: headingSecondary, bodyText: bodyColor, 
      button: btnBgKey, buttonHover: btnHoverBgKey, buttonText: btnText, buttonHoverText: btnHoverText,
      linkColor: getBestContrastKey(bgHex, ['accent', 'highlight', 'primary', 'neutralLight'], 4.5, 'neutralLight'),
      cardBg: '#000000', cardBorder: 'secondary', cardShadow: 'primary'
    };
  } else {
    const bgHex = p.neutralLight;
    const headingColor = getBestContrastKey(bgHex, ['primary', 'secondary', 'neutralDark', 'accent'], 4.5, 'neutralDark');
    const headingSecondary = getBestContrastKey(bgHex, ['secondary', 'primary', 'accent', 'neutralDark'].filter(k => k !== headingColor), 4.5, 'neutralDark');

    const bodyColor = getContrastRatio(bgHex, p.neutralDark) >= 4.5 ? 'neutralDark' : '#000000';
    
    const btnBgKey = 'primary';
    const potentialHover = ['secondary', 'accent', 'highlight', 'neutralDark'].filter(k => k !== btnBgKey);
    const btnHoverBgKey = potentialHover.find(k => getContrastRatio(bgHex, p[k]) >= 2.0) || 'neutralDark';

    const btnText = getContrastRatio(p[btnBgKey], '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
    const btnHoverText = getContrastRatio(p[btnHoverBgKey], '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
    
    return { 
      heroBg: 'neutralLight', heading: headingColor, headingHighlight: headingSecondary, bodyText: bodyColor, 
      button: btnBgKey, buttonHover: btnHoverBgKey, buttonText: btnText, buttonHoverText: btnHoverText,
      linkColor: getBestContrastKey(bgHex, ['primary', 'secondary', 'accent', 'neutralDark'], 4.5, 'neutralDark'),
      cardBg: '#ffffff', cardBorder: 'accent', cardShadow: 'primary'
    };
  }
};

const Notification = ({ message, show }) => (
  <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-6 py-3 rounded-full shadow-2xl transition-all duration-300 z-50 flex items-center gap-2 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
    <Check size={18} className="text-white" />
    <span className="text-sm font-medium">{message}</span>
  </div>
);

export default function App() {
  const [appTheme, setAppTheme] = useState('light');
  const isDark = appTheme === 'dark';

  const t = useMemo(() => ({
    bg: isDark ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]',
    text: isDark ? 'text-slate-200' : 'text-slate-900',
    textHeading: isDark ? 'text-white' : 'text-slate-900',
    textMuted: isDark ? 'text-slate-400' : 'text-slate-500',
    card: isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    cardHover: isDark ? 'hover:border-slate-700' : 'hover:border-slate-300',
    header: isDark ? 'bg-[#0B1120]/80 border-slate-800/60' : 'bg-white/80 border-slate-200/60',
    input: isDark ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-700' : 'bg-slate-50 border-slate-100 text-slate-700 placeholder-slate-400',
    btn: isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
    btnPrimary: isDark ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'bg-slate-900 hover:bg-slate-800 text-white',
    divider: isDark ? 'border-slate-800' : 'border-slate-200',
    modalOverlay: isDark ? 'bg-black/60' : 'bg-slate-900/40',
    iconBg: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-50 text-slate-400'
  }), [isDark]);

  const [seedColor, setSeedColor] = useState('#6366f1');
  const [palette, setPalette] = useState({
    primary: '#6366f1', secondary: '#4338ca', accent: '#a5b4fc',
    neutralDark: '#1e293b', neutralLight: '#f8fafc', highlight: '#facc15'
  });
  
  const [pinned, setPinned] = useState(new Set());
  const [userEdited, setUserEdited] = useState(new Set()); 
  const [showToast, setShowToast] = useState(false);
  const [copyMsg, setCopyMsg] = useState('');
  const [wireframeTheme, setWireframeTheme] = useState('light');
  const [customA11y, setCustomA11y] = useState({ bg: '#ffffff', fg: '#6366f1' });
  
  const [hoveredBtn, setHoveredBtn] = useState(false);
  const [hoveredLink, setHoveredLink] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);

  const [activeShadeKey, setActiveShadeKey] = useState(null);
  const [tempShade, setTempShade] = useState(null);

  // Image Extraction State
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [imageSrc, setImageSrc] = useState(null);
  const [popupPalette, setPopupPalette] = useState({ ...palette });
  const [activePopupSlot, setActivePopupSlot] = useState('primary');
  const canvasRef = useRef(null);

  const [visibleTrends, setVisibleTrends] = useState(6);
  const [hasLoadedMore, setHasLoadedMore] = useState(false);

  const [mapping, setMapping] = useState({
    heroBg: 'neutralLight', heading: 'primary', headingHighlight: 'secondary', bodyText: 'neutralDark',
    button: 'primary', buttonHover: 'secondary', buttonText: '#ffffff', buttonHoverText: '#ffffff', linkColor: 'primary',
    cardBg: '#ffffff', cardBorder: 'accent', cardShadow: 'primary'
  });

  const [lastGeneratedSeed, setLastGeneratedSeed] = useState('#6366f1');
  const [savedPalettes, setSavedPalettes] = useState([]);

  useEffect(() => {
    setSeedColor(palette.primary);
  }, [palette.primary]);

  const generateNewPalette = useCallback((baseHex, isRegenerating = false) => {
    if (!/^#[0-9A-F]{6}$/i.test(baseHex)) return;
    
    setPalette((prev) => {
      let refHex = baseHex;

      if (isRegenerating) {
          if (pinned.size === 0) {
              refHex = `#${Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')}`;
          } else {
              if (pinned.has('primary')) refHex = prev.primary;
              else if (pinned.has('secondary')) refHex = prev.secondary;
              else if (pinned.has('accent')) refHex = prev.accent;
              else if (pinned.has('highlight')) refHex = getComplementary(prev.highlight);
              else if (pinned.has('neutralDark')) refHex = prev.neutralDark;
              else if (pinned.has('neutralLight')) refHex = prev.neutralLight;
              else refHex = prev.primary;
          }
      }

      const pShift = isRegenerating ? (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 30) + 15) : 0;
      const secShift = isRegenerating ? -(Math.floor(Math.random() * 40) + 20) : -40; 
      const accShift = isRegenerating ? (Math.floor(Math.random() * 50) + 30) : 80;   
      const hlShift = isRegenerating ? (Math.floor(Math.random() * 60) - 30) : 0;

      const darkMixWeight = isRegenerating ? 0.70 + (Math.random() * 0.20) : 0.85;
      const lightMixWeight = isRegenerating ? 0.85 + (Math.random() * 0.10) : 0.90;

      const schemeMode = isRegenerating ? Math.random() : 0;
      let genP, genS, genA, genH;

      if (schemeMode < 0.35) {
          genP = adjustColor(refHex, pShift);
          genS = adjustColor(refHex, secShift);
          genA = adjustColor(refHex, accShift);
          genH = adjustColor(getComplementary(refHex), hlShift);
      } else if (schemeMode < 0.70) {
          const comp = getComplementary(refHex);
          genP = adjustColor(refHex, pShift);
          genS = adjustColor(comp, secShift);
          genA = adjustColor(comp, accShift);
          genH = adjustColor(refHex, hlShift > 0 ? hlShift : -hlShift);
      } else {
          const randomBase = `#${Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')}`;
          genP = mixColors(randomBase, refHex, 0.6);
          genS = mixColors(randomBase, refHex, 0.3);
          genA = mixColors(getComplementary(randomBase), refHex, 0.4);
          genH = getComplementary(genP);
      }

      const newPalette = { ...prev };

      ['primary', 'secondary', 'accent', 'neutralDark', 'neutralLight', 'highlight'].forEach(key => {
          if (pinned.has(key)) {
              newPalette[key] = prev[key];
          } else if (isRegenerating && userEdited.has(key)) {
              const manualShift = (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 25) + 10);
              newPalette[key] = adjustColor(prev[key], manualShift);
          } else {
              if (key === 'primary') newPalette.primary = (pinned.size > 0 && isRegenerating) ? genP : (isRegenerating && pinned.size === 0 ? refHex : baseHex);
              if (key === 'secondary') newPalette.secondary = isRegenerating ? genS : adjustColor(refHex, -40);
              if (key === 'accent') newPalette.accent = isRegenerating ? genA : adjustColor(refHex, 80);
              if (key === 'neutralDark') {
                  const darkBase = isRegenerating ? mixColors('#000000', '#0f172a', Math.random()) : '#0f172a';
                  newPalette.neutralDark = mixColors(darkBase, refHex, darkMixWeight);
              }
              if (key === 'neutralLight') {
                  const lightBase = isRegenerating ? mixColors('#ffffff', '#f8fafc', Math.random()) : '#f8fafc';
                  newPalette.neutralLight = mixColors(lightBase, refHex, lightMixWeight);
              }
              if (key === 'highlight') newPalette.highlight = isRegenerating ? genH : getComplementary(refHex);
          }
      });

      if (!pinned.has('neutralDark')) newPalette.neutralDark = ensureContrast(newPalette.neutralDark, newPalette.neutralLight, 7.0);
      if (!pinned.has('highlight')) newPalette.highlight = ensureContrast(newPalette.highlight, newPalette.neutralDark, 4.5);

      const usedColors = new Set();
      ['primary', 'secondary', 'accent', 'neutralDark', 'neutralLight', 'highlight'].forEach(key => {
          if (pinned.has(key)) usedColors.add(newPalette[key].toLowerCase());
      });

      ['primary', 'secondary', 'accent', 'highlight', 'neutralDark', 'neutralLight'].forEach(key => {
           if (!pinned.has(key)) {
               let safetyCounter = 0;
               while (usedColors.has(newPalette[key].toLowerCase()) && safetyCounter < 10) {
                   newPalette[key] = adjustColor(newPalette[key], 15);
                   safetyCounter++;
               }
               usedColors.add(newPalette[key].toLowerCase());
           }
      });

      setMapping(prevMapping => {
        const btnHex = newPalette[prevMapping.button] || prevMapping.button;
        const hoverHex = newPalette[prevMapping.buttonHover] || prevMapping.buttonHover;
        const newButtonText = getContrastRatio(btnHex, '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
        const newButtonHoverText = getContrastRatio(hoverHex, '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
        
        if (prevMapping.buttonText !== newButtonText || prevMapping.buttonHoverText !== newButtonHoverText) {
            return { ...prevMapping, buttonText: newButtonText, buttonHoverText: newButtonHoverText };
        }
        return prevMapping;
      });

      return newPalette;
    });
  }, [pinned, userEdited]);

  const handleSeedChange = (val) => {
    setSeedColor(val);
    if (/^#[0-9A-F]{6}$/i.test(val)) {
       setUserEdited(new Set()); 
       generateNewPalette(val, false);
    }
  };

  const handleRegenerate = () => {
    generateNewPalette(palette.primary, true);
  };

  const handleSavePalette = () => {
    if (savedPalettes.length < 3) {
      setSavedPalettes([...savedPalettes, { id: Date.now(), colors: { ...palette } }]);
      setCopyMsg('Palette saved for comparison!');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
    }
  };

  const handleRemoveSaved = (id, e) => {
    e.stopPropagation(); 
    setSavedPalettes(savedPalettes.filter(p => p.id !== id));
  };

  const handleRestoreSaved = (savedPalette) => {
    setPinned(new Set()); 
    setUserEdited(new Set());
    setPalette(savedPalette.colors);
    setSeedColor(savedPalette.colors.primary);
    setLastGeneratedSeed(savedPalette.colors.primary);
    setMapping(getSmartMapping(wireframeTheme, savedPalette.colors));
    setCustomA11y({ bg: savedPalette.colors.neutralLight, fg: savedPalette.colors.primary });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setImageSrc(event.target.result);
      reader.readAsDataURL(file);
    }
  };

  // Image color extraction algorithm
  useEffect(() => {
    if (imageSrc && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 800, maxHeight = 600;
        let width = img.width, height = img.height;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio; height *= ratio;
        }
        canvas.width = width; canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        // Scan pixels
        const imageData = ctx.getImageData(0, 0, width, height).data;
        const colors = [];
        const step = Math.max(1, Math.floor((width * height) / 250)); // Approx 250 samples
        for (let i = 0; i < width * height; i += step) {
          const idx = i * 4;
          colors.push(rgbToHex(imageData[idx], imageData[idx+1], imageData[idx+2]));
        }

        // Find 6 visually distinct colors
        let distinct = [];
        for (let hex of colors) {
          if (distinct.length >= 6) break;
          // Ensure min contrast difference between picked colors to guarantee variety
          if (!distinct.some(d => getContrastRatio(hex, d) < 1.4)) {
             distinct.push(hex);
          }
        }
        // Pad if image is incredibly monotone
        while (distinct.length < 6) {
           distinct.push(colors[Math.floor(Math.random() * colors.length)] || "#ffffff");
        }

        // Sort dynamically based on luminance to fit roles intelligently
        distinct.sort((a,b) => getLuminance(a) - getLuminance(b));
        
        setPopupPalette({
          primary: distinct[2],
          secondary: distinct[1],
          accent: distinct[3],
          neutralDark: distinct[0], // Darkest
          neutralLight: distinct[5], // Lightest
          highlight: distinct[4]
        });
      };
      img.src = imageSrc;
    }
  }, [imageSrc]);

  const handleCanvasClick = (e) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(pixel[0], pixel[1], pixel[2]);
    
    setPopupPalette(prev => ({...prev, [activePopupSlot]: hex}));
  };

  const applyImagePalette = () => {
    setPinned(new Set());
    setUserEdited(new Set());
    setPalette(popupPalette);
    setSeedColor(popupPalette.primary);
    setLastGeneratedSeed(popupPalette.primary);
    setMapping(getSmartMapping(wireframeTheme, popupPalette));
    setCustomA11y({ bg: popupPalette.neutralLight, fg: popupPalette.primary });
    closeImagePicker();
  };

  const closeImagePicker = () => {
    setShowImagePicker(false);
    setImageSrc(null);
  };

  const openImagePicker = () => {
    setPopupPalette({ ...palette }); // Start with current palette if they don't upload
    setActivePopupSlot('primary');
    setShowImagePicker(true);
  };

  const handleThemeChange = (newTheme) => {
    setWireframeTheme(newTheme);
    setMapping(getSmartMapping(newTheme, palette));
  };

  const applyTrendPalette = (trend) => {
    setPinned(new Set()); 
    setUserEdited(new Set());
    const newPalette = {
      primary: trend.colors[0], secondary: trend.colors[1], accent: trend.colors[2],
      neutralDark: trend.colors[0], neutralLight: trend.colors[3], highlight: trend.colors[4]
    };
    setPalette(newPalette);
    setSeedColor(trend.colors[0]);
    setLastGeneratedSeed(trend.colors[0]);
    setMapping(getSmartMapping(wireframeTheme, newPalette));
    setCustomA11y({ bg: newPalette.neutralLight, fg: newPalette.primary });
  };

  const togglePin = (key) => {
    const next = new Set(pinned);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setPinned(next);
  };

  const handleCopy = (text) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    setCopyMsg(`Copied ${text}`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
    document.body.removeChild(textArea);
  };

  const handleLoadMoreTrends = () => {
    setVisibleTrends(TRENDY_PALETTES.length);
    setHasLoadedMore(true);
  };

  const a11yInspectorRatio = useMemo(() => {
    return getContrastRatio(customA11y.bg, customA11y.fg).toFixed(2);
  }, [customA11y]);

  const blurbs = [
    { icon: <Zap size={20} />, title: "Dynamic Contrast", text: "Colors adapt automatically to maintain high visibility." },
    { icon: <Layout size={20} />, title: "Component Scale", text: "Test borders, surfaces, and shadows simultaneously." },
    { icon: <ShieldCheck size={20} />, title: "WCAG Approved", text: "Confidence that your palette works for every user." }
  ];

  return (
    <div className={`min-h-screen ${t.bg} ${t.text} font-sans selection:bg-indigo-500/30 relative transition-colors duration-300`}>
      <Notification message={copyMsg} show={showToast} />
      
      {/* Dynamic Image Color Picker Modal */}
      {showImagePicker && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className={`absolute inset-0 ${t.modalOverlay} backdrop-blur-sm transition-colors duration-300`} onClick={closeImagePicker}></div>
          <div className={`${isDark ? 'bg-slate-900' : 'bg-white'} rounded-[2.5rem] p-6 lg:p-8 shadow-2xl relative z-10 w-full max-w-5xl animate-in fade-in zoom-in-95 duration-200 border ${t.divider} max-h-[95vh] overflow-y-auto custom-scrollbar`}>
            
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-2xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                  <ImagePlus size={24} />
                </div>
                <div>
                  <h3 className={`text-2xl font-black ${t.textHeading}`}>Extract from Image</h3>
                  <p className={`text-sm font-medium ${t.textMuted}`}>Upload to auto-generate a palette, or click image to customize.</p>
                </div>
              </div>
              <button onClick={closeImagePicker} className={`p-3 rounded-full transition-colors ${t.btn}`}>
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              
              {/* Left Column: Image Canvas */}
              <div className="lg:col-span-3 flex flex-col gap-4">
                <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} rounded-3xl p-4 border-2 border-dashed min-h-[350px] flex flex-col items-center justify-center relative overflow-hidden`}>
                  {!imageSrc ? (
                    <label className={`flex flex-col items-center justify-center cursor-pointer p-12 w-full h-full transition-colors ${isDark ? 'text-slate-500 hover:text-indigo-400' : 'text-slate-400 hover:text-indigo-500'}`}>
                      <UploadCloud size={48} className="mb-4 opacity-50" />
                      <span className="font-bold text-sm">Click to upload an image</span>
                      <span className="text-xs mt-1 opacity-70">JPG, PNG, WebP</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                  ) : (
                    <div className="relative cursor-crosshair flex items-center justify-center w-full h-full">
                      <canvas 
                        ref={canvasRef} 
                        onClick={handleCanvasClick}
                        className={`max-w-full max-h-[450px] rounded-2xl shadow-sm border ${t.divider}`}
                      />
                    </div>
                  )}
                </div>
                {imageSrc && (
                  <label className={`w-full py-3 rounded-2xl font-bold text-sm transition-colors cursor-pointer text-center border shadow-sm ${t.btn}`}>
                    Upload Different Image
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                )}
              </div>

              {/* Right Column: Palette Customization */}
              <div className="lg:col-span-2 flex flex-col">
                <div className={`p-5 rounded-[2rem] border shadow-sm flex-1 flex flex-col ${t.card}`}>
                  <h4 className={`text-sm font-black mb-1 ${t.textHeading}`}>Generated Palette</h4>
                  <p className={`text-xs mb-6 ${t.textMuted}`}>Click a slot below to make it active, then click anywhere on your image to extract a specific color.</p>
                  
                  <div className="grid grid-cols-2 gap-3 flex-1 content-start">
                    {['primary', 'secondary', 'accent', 'neutralDark', 'neutralLight', 'highlight'].map((key) => {
                      const isActive = activePopupSlot === key;
                      const isLight = getLuminance(popupPalette[key]) > 0.5;
                      
                      return (
                        <button
                          key={key}
                          onClick={() => setActivePopupSlot(key)}
                          className={`relative p-3 rounded-2xl flex flex-col items-start gap-3 transition-all border-2 text-left ${isActive ? 'border-indigo-500 bg-indigo-500/5 shadow-md scale-105 z-10' : `border-transparent hover:border-slate-300 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}`}
                        >
                           <div className="w-full h-12 rounded-xl shadow-inner border border-black/5" style={{ backgroundColor: popupPalette[key] }}>
                             {isActive && (
                               <div className="absolute top-4 right-4 animate-pulse">
                                 <Pipette size={14} className={isLight ? 'text-slate-900' : 'text-white'} />
                               </div>
                             )}
                           </div>
                           <div>
                             <p className={`text-[10px] font-black uppercase tracking-widest ${t.textMuted}`}>{key}</p>
                             <p className={`text-sm font-mono font-black uppercase ${t.textHeading}`}>{popupPalette[key]}</p>
                           </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className={`mt-6 pt-6 border-t ${t.divider}`}>
                    <button 
                      onClick={applyImagePalette}
                      className={`w-full py-4 rounded-2xl font-black text-sm transition-all active:scale-95 flex items-center justify-center gap-2 shadow-xl shadow-indigo-500/20 ${t.btnPrimary}`}
                    >
                      <Check size={18} /> Apply Palette to Workspace
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Shade Picker Modal */}
      {activeShadeKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className={`absolute inset-0 ${t.modalOverlay} backdrop-blur-sm transition-colors duration-300`} onClick={() => setActiveShadeKey(null)}></div>
          <div className={`${isDark ? 'bg-slate-900' : 'bg-white'} rounded-[2.5rem] p-8 shadow-2xl relative z-10 w-full max-w-4xl animate-in fade-in zoom-in-95 duration-200 border ${t.divider}`}>
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-2xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                  <SlidersHorizontal size={24} />
                </div>
                <div>
                  <h3 className={`text-2xl font-black capitalize ${t.textHeading}`}>{activeShadeKey} Palette</h3>
                  <p className={`text-sm font-medium ${t.textMuted}`}>Select a new shade variation to update your workspace.</p>
                </div>
              </div>
              <button onClick={() => setActiveShadeKey(null)} className={`p-3 rounded-full transition-colors ${t.btn}`}>
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 md:grid-cols-11 gap-2 md:h-40">
                {generateShades(palette[activeShadeKey]).map((shade, i) => {
                  const isCurrent = shade.toLowerCase() === palette[activeShadeKey].toLowerCase();
                  const isSelected = tempShade?.toLowerCase() === shade.toLowerCase();
                  const isLight = getLuminance(shade) > 0.5;
                  
                  const shadeLabel = i === 0 ? 50 : (i === 10 ? 950 : i * 100);

                  return (
                    <button
                      key={i}
                      onClick={() => setTempShade(shade)}
                      className={`relative rounded-2xl overflow-hidden transition-all group min-h-[4rem] md:min-h-full ${isSelected ? 'ring-4 ring-indigo-500 ring-offset-2 scale-105 z-10 shadow-lg' : 'hover:scale-105 hover:z-10 shadow-sm'}`}
                      style={{ backgroundColor: shade }}
                    >
                      <span className={`absolute top-3 left-3 text-[10px] font-black opacity-50 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {shadeLabel}
                      </span>
                      {isCurrent && (
                         <div className="absolute top-3 right-3" title="Current Shade">
                            <div className={`w-2.5 h-2.5 rounded-full ${isLight ? 'bg-slate-900' : 'bg-white'} shadow-sm`}></div>
                         </div>
                      )}
                      <span className={`absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {shade}
                      </span>
                    </button>
                  );
                })}
              </div>
              
              <div className={`flex flex-col sm:flex-row items-center justify-between mt-6 pt-8 border-t ${t.divider} gap-6`}>
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <div className={`w-14 h-14 rounded-2xl shadow-inner border ${t.divider}`} style={{backgroundColor: tempShade}}></div>
                  <div>
                    <p className={`text-[10px] font-black uppercase tracking-widest ${t.textMuted}`}>Selected Output</p>
                    <p className={`text-xl font-mono font-black uppercase ${t.textHeading}`}>{tempShade}</p>
                  </div>
                </div>
                <div className="flex gap-3 w-full sm:w-auto">
                  <button onClick={() => setActiveShadeKey(null)} className={`flex-1 sm:flex-none px-6 py-4 rounded-2xl font-bold text-sm transition-colors ${t.btn}`}>
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      setPalette(prev => ({...prev, [activeShadeKey]: tempShade}));
                      setUserEdited(prev => new Set(prev).add(activeShadeKey));
                      if (activeShadeKey === 'primary') {
                         setSeedColor(tempShade);
                         setLastGeneratedSeed(tempShade);
                      }
                      setActiveShadeKey(null);
                    }}
                    className={`flex-1 sm:flex-none px-8 py-4 rounded-2xl font-black text-sm transition-all active:scale-95 flex items-center justify-center gap-2 ${t.btnPrimary}`}
                  >
                    <Check size={18} /> Update Workspace
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className={`${t.header} backdrop-blur-md border-b sticky top-0 z-40 transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md">
              <Palette size={22} />
            </div>
            <div>
              <h1 className={`text-xl font-black tracking-tight ${t.textHeading}`}>
                ColorPaletteCreator
              </h1>
            </div>
          </div>
          
          <div className={`flex items-center gap-4 text-sm font-bold ${t.textMuted}`}>
             <a href="#workspace" className={`hover:${isDark ? 'text-white' : 'text-slate-900'} transition-colors hidden sm:inline-block`}>Workspace</a>
             <a href="#a11y" className={`hover:${isDark ? 'text-white' : 'text-slate-900'} transition-colors hidden sm:inline-block`}>A11y</a>
             <a href="#palettes" className={`hover:${isDark ? 'text-white' : 'text-slate-900'} transition-colors hidden sm:inline-block`}>Palettes</a>
             
             <div className={`w-px h-6 mx-1 border-l ${t.divider} hidden sm:inline-block`}></div>

             <button 
               onClick={() => setAppTheme(isDark ? 'light' : 'dark')}
               className={`p-2 rounded-xl transition-all ${isDark ? 'bg-slate-800 text-amber-400 hover:bg-slate-700' : 'bg-slate-100 text-indigo-600 hover:bg-slate-200'}`}
               title="Toggle App Theme"
             >
               {isDark ? <Sun size={18} /> : <Moon size={18} />}
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-20">
        
        {/* Sleek Seed Input Section */}
        <section className="flex flex-col items-center justify-center text-center pt-8 pb-4">
           <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-6 border ${isDark ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>
             <Sparkles size={12} /> Color Engine Ready
           </div>
           <h2 className={`text-4xl md:text-5xl font-black mb-4 tracking-tight ${t.textHeading}`}>Design with perfect color logic.</h2>
           <p className={`mb-8 max-w-lg text-sm md:text-base leading-relaxed ${t.textMuted}`}>
             Enter a base hex code to generate a fully harmonious, accessibility-first color palette.
           </p>
           
           <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-xl">
             <div className={`flex items-center gap-2 p-2 rounded-full shadow-xl shadow-slate-200/10 border w-full transition-all focus-within:ring-4 focus-within:ring-indigo-500/20 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
               <div className="relative shrink-0 ml-1">
                 <input 
                   type="color" 
                   value={palette.primary}
                   onChange={(e) => handleSeedChange(e.target.value)}
                   className="w-12 h-12 rounded-full cursor-pointer opacity-0 absolute inset-0 z-10" 
                 />
                 <div className={`w-12 h-12 rounded-full shadow-inner border ${t.divider}`} style={{backgroundColor: palette.primary}}></div>
               </div>
               <input 
                 type="text" 
                 value={palette.primary}
                 onChange={(e) => handleSeedChange(e.target.value)}
                 placeholder="#HEX"
                 className={`flex-1 bg-transparent border-none text-2xl font-mono font-black focus:ring-0 uppercase w-full ml-2 ${isDark ? 'text-white placeholder-slate-700' : 'text-slate-700 placeholder-slate-300'}`} 
               />
             </div>
             
             <button 
               onClick={openImagePicker}
               className={`p-4 rounded-full shadow-sm transition-all active:scale-95 flex items-center gap-2 font-bold text-sm shrink-0 border ${t.btn}`}
               title="Extract from Image"
             >
               <ImagePlus size={20} />
             </button>
           </div>
        </section>

        {/* Workspace Grid */}
        <section id="workspace">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <div>
              <h2 className={`text-2xl font-black ${t.textHeading}`}>Palette Workspace</h2>
              <p className={`text-sm ${t.textMuted}`}>Fine-tune individual shades or lock them to freeze during generation.</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                 onClick={handleSavePalette}
                 disabled={savedPalettes.length >= 3}
                 className={`flex items-center gap-2 px-5 py-2.5 border rounded-xl text-sm font-bold transition-all shadow-sm ${savedPalettes.length >= 3 ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'} ${t.btn}`}
                 title="Save up to 3 palettes for comparison"
               >
                 <Bookmark size={16} /> 
                 {savedPalettes.length >= 3 ? 'Max Saved (3/3)' : 'Save'}
               </button>
              <button 
                 onClick={handleRegenerate}
                 className={`flex items-center gap-2 px-5 py-2.5 border rounded-xl text-sm font-bold transition-all active:scale-95 shadow-sm ${t.btn}`}
               >
                 <RefreshCw size={16} /> Regenerate
               </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
            {['primary', 'secondary', 'accent', 'neutralDark', 'neutralLight', 'highlight'].map((key) => {
              const hex = palette[key];
              const isHexLight = getLuminance(hex) > 0.5;
              const iconColor = isHexLight ? 'text-slate-900' : 'text-white';
              const btnBgHover = isHexLight ? 'bg-black/10 hover:bg-black/20' : 'bg-white/20 hover:bg-white/30';
              const activePinBg = isHexLight ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-900 shadow-md';

              return (
              <div key={key} className={`relative rounded-[2rem] p-3 border shadow-sm transition-all hover:shadow-lg hover:-translate-y-1 group ${t.card} ${t.cardHover}`}>
                
                <div className="h-32 w-full rounded-[1.5rem] relative shadow-inner mb-4 transition-colors duration-300" style={{ backgroundColor: hex }}>
                  
                  {/* Top Actions: Pin & Copy */}
                  <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                    <button 
                      onClick={() => togglePin(key)}
                      className={`p-2 rounded-xl backdrop-blur-md transition-all ${pinned.has(key) ? activePinBg : `${btnBgHover} ${iconColor} opacity-0 group-hover:opacity-100`}`}
                      title={pinned.has(key) ? "Unlock Color" : "Lock Color"}
                    >
                      {pinned.has(key) ? <Lock size={16} /> : <Unlock size={16} />}
                    </button>
                    
                    <button 
                      onClick={() => handleCopy(hex)}
                      className={`p-2 rounded-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all active:scale-90 ${btnBgHover} ${iconColor}`}
                      title="Copy Hex"
                    >
                      <Copy size={16} />
                    </button>
                  </div>

                  {/* Bottom Actions: Edit & Adjust Shades */}
                  <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end z-10">
                    <label 
                      className={`p-2 rounded-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all active:scale-90 ${btnBgHover} ${iconColor} cursor-pointer relative flex items-center justify-center`}
                      title="Custom Color"
                    >
                      <Pipette size={16} />
                      <input 
                        type="color" 
                        value={hex}
                        onChange={(e) => {
                          const newHex = e.target.value;
                          setPalette(prev => ({...prev, [key]: newHex}));
                          setUserEdited(prev => new Set(prev).add(key)); // Flag intentional manual change
                          if (key === 'primary') {
                              setSeedColor(newHex);
                              setLastGeneratedSeed(newHex);
                          }
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                    </label>

                    <button 
                      onClick={() => { setActiveShadeKey(key); setTempShade(hex); }}
                      className={`p-2 rounded-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all active:scale-95 shadow-sm ${btnBgHover} ${iconColor}`}
                      title="Adjust Shades"
                    >
                      <SlidersHorizontal size={16} />
                    </button>
                  </div>

                </div>

                <div className="px-2 pb-1">
                  <p className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 ${t.textMuted}`}>{key}</p>
                  <div className="flex items-center justify-between">
                    <input 
                      type="text" 
                      value={hex}
                      onChange={(e) => {
                        const newHex = e.target.value;
                        setPalette(prev => ({...prev, [key]: newHex}));
                        setUserEdited(prev => new Set(prev).add(key)); // Flag intentional manual change
                        if (key === 'primary' && /^#[0-9A-F]{6}$/i.test(newHex)) {
                            setSeedColor(newHex);
                            setLastGeneratedSeed(newHex);
                        }
                      }}
                      className={`text-sm font-mono font-black uppercase bg-transparent border-none p-0 focus:ring-0 w-24 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                    />
                    <div className={`w-2 h-2 rounded-full border ${isHexLight ? 'bg-amber-100 border-amber-200' : 'bg-slate-800 border-slate-700'}`}></div>
                  </div>
                </div>
              </div>
            );
            })}
          </div>

          {/* Saved Palettes Shelf */}
          {savedPalettes.length > 0 && (
            <div className={`mt-10 pt-8 border-t ${t.divider} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
              <h3 className={`text-sm font-black mb-4 uppercase tracking-widest ${t.textMuted}`}>
                Saved for Comparison ({savedPalettes.length}/3)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {savedPalettes.map((sp) => (
                  <div 
                    key={sp.id} 
                    onClick={() => handleRestoreSaved(sp)}
                    className={`p-4 rounded-[1.5rem] border shadow-sm transition-all cursor-pointer group hover:-translate-y-1 ${t.card} hover:border-indigo-500/50 hover:shadow-indigo-500/10`}
                  >
                    <div className="flex justify-between items-center mb-3">
                      <span className={`text-xs font-bold ${t.textHeading}`}>Palette Snapshot</span>
                      <button 
                        onClick={(e) => handleRemoveSaved(sp.id, e)} 
                        className="p-1.5 rounded-full hover:bg-red-500/10 text-slate-400 hover:text-red-500 transition-colors"
                        title="Remove Saved Palette"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="flex h-12 rounded-xl overflow-hidden shadow-inner border border-black/5">
                      {['primary', 'secondary', 'accent', 'neutralDark', 'neutralLight', 'highlight'].map(k => (
                        <div key={k} className="flex-1 transition-transform group-hover:scale-105" style={{ backgroundColor: sp.colors[k] }} title={`${k}: ${sp.colors[k]}`} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Visualizer Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* UI Painter */}
          <div className="lg:col-span-4 relative">
            <div className={`p-6 lg:p-8 rounded-[2.5rem] border shadow-sm flex flex-col h-[600px] lg:h-auto lg:absolute lg:inset-0 w-full ${t.card}`}>
              <div className="flex items-center justify-between mb-6 shrink-0">
                <div className="flex items-center gap-3">
                  <Layout className="text-indigo-500" size={24} />
                  <h3 className={`font-black text-xl ${t.textHeading}`}>UI Painter</h3>
                </div>
                <div className={`flex p-1 rounded-2xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                    <button 
                      onClick={() => handleThemeChange('light')} 
                      className={`p-2 rounded-xl transition-all ${wireframeTheme === 'light' ? (isDark ? 'bg-slate-800 text-indigo-400 shadow-sm' : 'bg-white shadow-sm text-indigo-600') : 'text-slate-400 hover:text-slate-300'}`}
                    >
                      <Sun size={16}/>
                    </button>
                    <button 
                      onClick={() => handleThemeChange('dark')} 
                      className={`p-2 rounded-xl transition-all ${wireframeTheme === 'dark' ? (isDark ? 'bg-slate-800 text-indigo-400 shadow-sm' : 'bg-slate-900 text-white shadow-sm') : 'text-slate-400 hover:text-slate-300'}`}
                    >
                      <Moon size={16}/>
                    </button>
                </div>
              </div>
              
              <div className="space-y-4 flex-1 min-h-0 overflow-y-auto pr-3 pb-2 custom-scrollbar">
                {Object.keys(mapping).filter(item => item !== 'buttonHoverText').map((item) => (
                  <div key={item} className="space-y-1.5">
                    <label className={`text-[10px] font-black uppercase tracking-widest block pl-1 ${t.textMuted}`}>{item.replace(/([A-Z])/g, ' $1').trim()}</label>
                    <div className="relative group">
                      <select 
                        className={`w-full rounded-2xl text-xs font-bold py-3 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 appearance-none cursor-pointer transition-colors ${t.input}`}
                        value={mapping[item]}
                        onChange={(e) => {
                          const newColor = e.target.value;
                          setMapping(prev => {
                            const nextMapping = { ...prev, [item]: newColor };
                            if (item === 'button' || item === 'buttonHover') {
                               const btnHex = palette[nextMapping.button] || nextMapping.button;
                               const hoverHex = palette[nextMapping.buttonHover] || nextMapping.buttonHover;
                               nextMapping.buttonText = getContrastRatio(btnHex, '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
                               nextMapping.buttonHoverText = getContrastRatio(hoverHex, '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
                            }
                            return nextMapping;
                          });
                        }}
                      >
                        {Object.keys(palette).map(k => <option key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
                        <option value="#ffffff">Pure White</option>
                        <option value="#000000">Pure Black</option>
                      </select>
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg shadow-sm transition-transform group-hover:scale-110 border ${isDark ? 'border-white/10' : 'border-black/10'}`} style={{ backgroundColor: palette[mapping[item]] || mapping[item] }}></div>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => handleThemeChange(wireframeTheme)}
                className={`w-full mt-6 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase transition-all active:scale-95 shrink-0 border ${t.btn}`}
              >
                <RotateCcw size={12}/> Reset Mapping to Theme
              </button>

              {/* Gradients Section */}
              <div className={`mt-6 pt-6 border-t shrink-0 ${t.divider}`}>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={16} className="text-indigo-500" />
                  <h4 className={`text-[10px] font-black uppercase tracking-widest ${t.textMuted}`}>CSS Gradients</h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`,
                    `linear-gradient(135deg, ${palette.primary}, ${palette.accent})`,
                    `linear-gradient(135deg, ${palette.accent}, ${palette.highlight})`,
                    `linear-gradient(135deg, ${palette.secondary}, ${palette.neutralDark})`
                  ].map((grad, i) => (
                    <button
                      key={i}
                      onClick={() => handleCopy(`background: ${grad};`)}
                      className={`h-14 rounded-2xl shadow-sm border transition-transform hover:scale-105 active:scale-95 group relative overflow-hidden ${isDark ? 'border-white/5' : 'border-black/5'}`}
                      style={{ background: grad }}
                      title="Copy CSS"
                    >
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Copy size={16} className="text-white" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Real-World Simulator */}
          <div className="lg:col-span-8 flex flex-col">
            <div className={`rounded-[3rem] p-2 border shadow-xl overflow-hidden transition-all duration-700 flex-1 flex flex-col ${wireframeTheme === 'dark' ? 'bg-[#0f172a] border-slate-800 shadow-slate-900/50' : 'bg-white border-slate-200 shadow-slate-200/50'}`}>
              <div 
                className="rounded-[2.5rem] p-8 md:p-12 lg:p-16 text-center flex-1 flex flex-col items-center justify-center transition-colors duration-500 relative overflow-hidden min-h-[600px]"
                style={{ backgroundColor: palette[mapping.heroBg] || mapping.heroBg }}
              >
                <div className="max-w-2xl mx-auto relative z-10 w-full">
                  <div 
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest mb-8 border backdrop-blur-sm transition-colors"
                    style={{ 
                      backgroundColor: `${palette[mapping.heading] || mapping.heading}15`, 
                      borderColor: `${palette[mapping.heading] || mapping.heading}30`,
                      color: palette[mapping.heading] || mapping.heading 
                    }}
                  >
                    <Zap size={12} fill="currentColor"/> Real-World Simulation
                  </div>
                  
                  <h3 
                    className="text-4xl md:text-6xl font-black mb-6 leading-[1.15] transition-colors"
                  >
                    <span style={{ color: palette[mapping.heading] || mapping.heading }}>Visualize color</span> <br/>
                    <span 
                      className="italic opacity-90 transition-colors"
                      style={{ color: palette[mapping.headingHighlight] || mapping.headingHighlight }}
                    >
                      in context.
                    </span>
                  </h3>
                  
                  <p 
                    className="text-base md:text-lg font-medium mb-10 opacity-80 leading-relaxed transition-colors max-w-md mx-auto"
                    style={{ color: palette[mapping.bodyText] || mapping.bodyText }}
                  >
                    Instantly preview how your generated palette maps to typography, surfaces, and actionable elements.
                  </p>
                  
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-16">
                    <button 
                      onMouseEnter={() => setHoveredBtn(true)}
                      onMouseLeave={() => setHoveredBtn(false)}
                      className="px-8 py-4 rounded-[1.5rem] font-black text-sm flex items-center gap-2 shadow-xl hover:-translate-y-1 active:scale-95 transition-all group"
                      style={{ 
                        backgroundColor: hoveredBtn ? (palette[mapping.buttonHover] || mapping.buttonHover) : (palette[mapping.button] || mapping.button), 
                        color: hoveredBtn ? (mapping.buttonHoverText) : (mapping.buttonText)
                      }}
                    >
                      Get Started <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                    
                    <a 
                      href="#/"
                      onMouseEnter={() => setHoveredLink(true)}
                      onMouseLeave={() => setHoveredLink(false)}
                      className="font-bold text-sm flex items-center gap-1 transition-all cursor-pointer"
                      style={{
                        color: palette[mapping.linkColor] || mapping.linkColor,
                        textDecoration: hoveredLink ? 'underline' : 'none',
                        textUnderlineOffset: '4px'
                      }}
                    >
                      View Documentation
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                    {blurbs.map((card, i) => {
                      const shadowHex = palette[mapping.cardShadow] || mapping.cardShadow;
                      const isHovered = hoveredCard === i;
                      return (
                        <div 
                          key={i}
                          onMouseEnter={() => setHoveredCard(i)}
                          onMouseLeave={() => setHoveredCard(null)}
                          className="p-6 rounded-[1.5rem] transition-all duration-300 border backdrop-blur-sm flex flex-col gap-4"
                          style={{
                            backgroundColor: palette[mapping.cardBg] || mapping.cardBg,
                            borderColor: isHovered ? (palette[mapping.buttonHover] || mapping.buttonHover) : (palette[mapping.cardBorder] || mapping.cardBorder),
                            boxShadow: isHovered ? `0 20px 40px -10px ${shadowHex}50` : 'none',
                            transform: isHovered ? 'translateY(-4px)' : 'none'
                          }}
                        >
                          <div 
                            className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors" 
                            style={{ 
                              backgroundColor: `${palette[mapping.headingHighlight] || mapping.headingHighlight}20`, 
                              color: palette[mapping.headingHighlight] || mapping.headingHighlight 
                            }}
                          >
                            {card.icon}
                          </div>
                          <div>
                            <h4 className="font-bold text-base transition-colors mb-1" style={{ color: palette[mapping.heading] || mapping.heading }}>
                              {card.title}
                            </h4>
                            <p className="text-xs font-medium opacity-80 leading-relaxed transition-colors" style={{ color: palette[mapping.bodyText] || mapping.bodyText }}>
                              {card.text}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>
                
                <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[100px] opacity-20 pointer-events-none transition-colors duration-700" style={{ backgroundColor: palette.accent }}></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full blur-[80px] opacity-20 pointer-events-none transition-colors duration-700" style={{ backgroundColor: palette.secondary }}></div>
              </div>
            </div>
          </div>
        </section>

        {/* Accessibility & Compliance */}
        <section id="a11y" className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className={`rounded-[3rem] p-10 md:p-12 text-white flex flex-col justify-between relative overflow-hidden shadow-2xl ${isDark ? 'bg-[#050B14] border border-slate-800' : 'bg-slate-900 border border-slate-900'}`}>
                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/20">
                          <ShieldCheck size={28} />
                        </div>
                        <div>
                          <h2 className="text-3xl font-black text-white">Ally Inspector</h2>
                          <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400">WCAG Contrast Tool</p>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-12">
                        <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase text-slate-400 block tracking-widest">Background</label>
                          <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10 hover:border-white/30 transition-colors">
                            <input type="color" value={customA11y.bg} onChange={e => setCustomA11y({...customA11y, bg: e.target.value})} className="w-10 h-10 rounded-xl bg-transparent cursor-pointer border-none" />
                            <input type="text" value={customA11y.bg} onChange={e => setCustomA11y({...customA11y, bg: e.target.value})} className="bg-transparent border-none w-full text-xs font-mono font-bold text-white focus:ring-0 uppercase p-0" />
                          </div>
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase text-slate-400 block tracking-widest">Foreground</label>
                          <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10 hover:border-white/30 transition-colors">
                            <input type="color" value={customA11y.fg} onChange={e => setCustomA11y({...customA11y, fg: e.target.value})} className="w-10 h-10 rounded-xl bg-transparent cursor-pointer border-none" />
                            <input type="text" value={customA11y.fg} onChange={e => setCustomA11y({...customA11y, fg: e.target.value})} className="bg-transparent border-none w-full text-xs font-mono font-bold text-white focus:ring-0 uppercase p-0" />
                          </div>
                        </div>
                    </div>
                </div>
                
                <div className="rounded-[2.5rem] p-10 flex flex-col items-center justify-center gap-5 border border-white/10 shadow-inner relative z-10 transition-colors duration-300" style={{ backgroundColor: customA11y.bg, color: customA11y.fg }}>
                    <div className="text-7xl md:text-8xl font-black tabular-nums tracking-tighter">{a11yInspectorRatio}</div>
                    <div className="flex gap-3">
                        <span className={`px-5 py-2 rounded-full text-[10px] font-black uppercase ${getContrastLevel(a11yInspectorRatio).color} text-white shadow-lg`}>
                            {getContrastLevel(a11yInspectorRatio).label}
                        </span>
                        <span className="px-5 py-2 rounded-full text-[10px] font-black uppercase bg-black/10 backdrop-blur-md hidden sm:inline-block">
                           {getContrastLevel(a11yInspectorRatio).text}
                        </span>
                    </div>
                </div>

                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none -mr-20 -mt-20"></div>
            </div>

            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className={`text-2xl font-black ${t.textHeading}`}>Scorecard</h2>
                  <p className={`text-sm ${t.textMuted}`}>Automated palette health check.</p>
                </div>
                <span className={`text-[10px] font-black uppercase border rounded-full px-4 py-1.5 ${isDark ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>WCAG Check</span>
              </div>
              
              <div className="grid grid-cols-1 gap-5">
                {[
                  { bg: palette.primary, fg: palette.neutralLight, l: 'Brand Key on Light' },
                  { bg: palette.neutralDark, fg: palette.highlight, l: 'Interface Dark on Pop' },
                  { bg: palette.accent, fg: palette.neutralDark, l: 'Soft Surface Content' },
                  { bg: palette.secondary, fg: '#ffffff', l: 'Action Depth Text' },
                ].map((c, i) => {
                  const ratio = getContrastRatio(c.bg, c.fg).toFixed(1);
                  const level = getContrastLevel(ratio);
                  return (
                    <div key={i} className={`p-6 rounded-[2rem] border flex items-center justify-between group transition-all hover:shadow-md ${t.card} ${t.cardHover}`}>
                      <div className="flex items-center gap-4 sm:gap-6">
                        <div className="flex -space-x-4">
                          <div className={`w-12 h-12 rounded-2xl border-2 shadow-sm transition-transform group-hover:-translate-x-2 ${isDark ? 'border-slate-800' : 'border-white'}`} style={{ backgroundColor: c.bg }}></div>
                          <div className={`w-12 h-12 rounded-2xl border-2 shadow-sm transition-transform group-hover:translate-x-2 ${isDark ? 'border-slate-800' : 'border-white'}`} style={{ backgroundColor: c.fg }}></div>
                        </div>
                        <div>
                          <p className={`text-sm font-black ${t.textHeading}`}>{c.l}</p>
                          <p className={`text-[10px] font-black uppercase tracking-widest mt-1 ${t.textMuted}`}>{ratio}:1 Ratio</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-4">
                        <span className={`px-4 py-1.5 rounded-xl flex items-center justify-center text-[10px] font-black text-white ${level.color}`}>
                          {level.label}
                        </span>
                        <button 
                          onClick={() => setCustomA11y({ bg: c.bg, fg: c.fg })} 
                          className={`p-3 rounded-xl transition-all ${t.btn}`}
                          title="Test in Inspector"
                        >
                          <MousePointer2 size={18} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
        </section>

        {/* Palette Library */}
        <section id="palettes">
          <div className="flex items-center gap-4 mb-8">
            <div className={`p-3 rounded-2xl border ${isDark ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
              <Sparkles size={24} />
            </div>
            <div>
              <h2 className={`text-3xl font-black ${t.textHeading}`}>Palette Library</h2>
              <p className={`text-sm ${t.textMuted}`}>Curated industry profiles. Click to override your workspace.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TRENDY_PALETTES.slice(0, visibleTrends).map((trend, idx) => (
              <div 
                key={idx} 
                className={`p-6 rounded-[2.5rem] border transition-all cursor-pointer group hover:shadow-xl hover:-translate-y-1 ${palette.primary === trend.colors[0] ? (isDark ? 'bg-slate-900 border-indigo-500 ring-4 ring-indigo-500/20 shadow-md' : 'bg-white border-indigo-400 ring-4 ring-indigo-50 shadow-md') : t.card}`}
                onClick={() => applyTrendPalette(trend)}
              >
                <div className="flex justify-between items-center mb-5">
                  <h4 className={`font-bold text-sm tracking-tight ${t.textHeading}`}>{trend.name}</h4>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${palette.primary === trend.colors[0] ? 'bg-indigo-600 text-white' : t.iconBg}`}>
                    {palette.primary === trend.colors[0] ? <Check size={14} /> : <ArrowRight size={14} />}
                  </div>
                </div>
                <div className="flex h-16 rounded-[1.25rem] overflow-hidden shadow-inner mb-4 border border-black/5">
                  {trend.colors.map((c, ci) => (
                    <div key={ci} className="flex-1 transition-transform group-hover:scale-105" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="flex justify-between px-1">
                   {trend.colors.slice(0, 3).map((c, ci) => (
                     <span key={ci} className={`text-[9px] font-mono font-bold uppercase ${t.textMuted}`}>{c}</span>
                   ))}
                   <span className={`text-[9px] font-mono font-bold opacity-50 ${t.textMuted}`}>+{trend.colors.length - 3}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            {!hasLoadedMore ? (
              <button 
                onClick={handleLoadMoreTrends} 
                className={`px-8 py-3 rounded-full font-bold text-sm transition-all flex items-center gap-2 shadow-sm border ${t.btn}`}
              >
                <Plus size={16} /> Load More Palettes
              </button>
            ) : (
              <a 
                href="https://coolors.co/palettes/trending" 
                target="_blank" 
                rel="noopener noreferrer"
                className={`px-8 py-3 rounded-full font-bold text-sm transition-all flex items-center gap-2 shadow-sm border ${t.btn}`}
              >
                Explore Endless Palettes on Coolors.co <ExternalLink size={16} />
              </a>
            )}
          </div>
        </section>

      </main>

      <footer className={`${isDark ? 'bg-slate-950 border-slate-900' : 'bg-white border-slate-200'} border-t py-16 mt-20 transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8 text-center md:text-left">
            <div className="flex items-center gap-3">
               <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${t.iconBg}`}><Palette size={16}/></div>
               <span className={`font-black text-xl tracking-tighter ${t.textHeading}`}>ColorPaletteCreator</span>
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-widest ${t.textMuted}`}>© 2026 Core Design System</p>
        </div>
      </footer>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: ${isDark ? '#334155' : '#e2e8f0'}; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: ${isDark ? '#475569' : '#cbd5e1'}; }
      `}} />
    </div>
  );
}