'use client';

import {IdentifyFoodOutput, identifyFood} from '@/ai/flows/identify-food';
import {generateCookingInstructions} from '@/ai/flows/generate-cooking-instructions';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {toast} from '@/hooks/use-toast';
import {
  BookOpen,
  Camera,
  Check,
  Clock,
  Copy,
  Flame,
  History,
  Info,
  Loader2,
  Mic,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Star,
  StarOff,
  Timer,
  Upload,
  Utensils,
  ChefHat,
} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  CookbookEntry,
  FoodState,
  QuantityType,
  cookbookGroups,
  cookbookSize,
  getQuickRecipe,
  quickPickNames,
  searchCookbook,
} from '@/lib/quick-cookbook';

// A result from the built-in cookbook or from the model.
type CookingInfo = IdentifyFoodOutput & {
  timeLabel?: string;
  source?: 'cookbook' | 'photo' | 'ai';
  matchName?: string;
};

// A model error is not useful on a cooking card. Say what to do next.
function friendlyError(message?: string) {
  const text = (message ?? '').toLowerCase();
  if (text.includes('503') || text.includes('high demand')) {
    return 'The AI cookbook is busy right now. Please try again in a moment.';
  }
  if (text.includes('429') || text.includes('quota')) {
    return 'The AI cookbook has reached its limit for now. Please try a common food.';
  }
  if (text.includes('api key') || text.includes('permission') || text.includes('401')) {
    return 'The AI service is not set up. Please pick a common food.';
  }
  return 'Could not get instructions for this food. Please try again.';
}

const stateOptions: {value: FoodState; label: string}[] = [
  {value: 'fresh', label: 'Fresh'},
  {value: 'frozen', label: 'Frozen'},
  {value: 'chilled', label: 'Chilled'},
  {value: 'precooked', label: 'Pre-cooked'},
];

export default function Home() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [cookingInfo, setCookingInfo] = useState<CookingInfo | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isCameraInitializing, setIsCameraInitializing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [currentDeviceId, setCurrentDeviceId] = useState<string | null>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isLoadingInstructions, setIsLoadingInstructions] = useState(false);
  const [identificationError, setIdentificationError] = useState<string | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const timerInterval = useRef<NodeJS.Timeout | null>(null);
  const timerAudioRef = useRef<HTMLAudioElement | null>(null);
  const [manualFoodName, setManualFoodName] = useState('');
  const [cookbookOpen, setCookbookOpen] = useState(false);
  const [cookbookQuery, setCookbookQuery] = useState('');
  const manualNameRef = useRef('');
  const spokenNameRef = useRef('');
  const searchRef = useRef<(name?: string) => void>(() => {});
  const [foodHistory, setFoodHistory] = useState<{name: string; favorite: boolean}[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [sharePlatform, setSharePlatform] = useState<'facebook' | 'whatsapp' | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [quantityType, setQuantityType] = useState<QuantityType>('count');
  const [quantityValue, setQuantityValue] = useState('');
  const [foodState, setFoodState] = useState<FoodState>('fresh');
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number | null>(null);

  // Temperature display in the chosen unit. Keeps a range such as "180-200".
  function formatTemp(celsius?: string | number | null) {
    if (celsius === undefined || celsius === null || celsius === '') return '—';
    const text = String(celsius).trim();
    const toNumber = (raw: string) => parseFloat(raw.replace(',', '.'));
    const convert = (raw: string) => {
      const value = toNumber(raw);
      return unit === 'F' ? `${Math.round((value * 9) / 5 + 32)}` : `${Math.round(value)}`;
    };
    const parts = text.split(/(\s*(?:-|–|—|to)\s*)/i);
    const values = parts.filter((_, index) => index % 2 === 0);
    if (values.some(value => isNaN(toNumber(value)))) return text;
    const converted = parts.map((part, index) => (index % 2 === 0 ? convert(part) : part)).join('');
    return `${converted} °${unit}`;
  }

  // Read minutes from a number or a range such as "18-22". Use the longer
  // time, so the timer does not stop before the food is done.
  function parseMinutes(time?: string | number | null) {
    if (time === undefined || time === null) return NaN;
    if (typeof time === 'number') return Math.round(time);
    const found = String(time).match(/\d+(?:[.,]\d+)?/g);
    if (!found) return NaN;
    return Math.round(Math.max(...found.map(value => parseFloat(value.replace(',', '.')))));
  }

  const getDisplayTime = useCallback(
    (info: CookingInfo) => info.timeLabel ?? `${info.cookingTimeMinutes} min`,
    []
  );

  // Keep the chosen unit between visits, and in the browser only.
  useEffect(() => {
    const saved = localStorage.getItem('airfryer_temp_unit');
    if (saved === 'C' || saved === 'F') setUnit(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem('airfryer_temp_unit', unit);
  }, [unit]);

  // A small tip under the result.
  function getCookingTip(foodName?: string) {
    const tips: Record<string, string> = {
      chicken: 'Let chicken rest a few minutes before you cut it, so the juice stays in.',
      wings: 'Toss the wings in sauce after the cook, so they stay crisp.',
      fries: 'Shake the basket halfway for even, crisp fries.',
      chips: 'Shake the basket halfway for even, crisp chips.',
      fish: 'Oil the fish lightly to stop it sticking.',
      salmon: 'Cook salmon skin side down and do not flip it.',
      steak: 'Let the steak rest 5 minutes before you cut it.',
      bacon: 'Keep bacon in one flat layer for the crispest result.',
      vegetable: 'Cut the pieces to the same size, so they finish together.',
      shrimp: 'Do not crowd shrimp, or they steam instead of crisp.',
      pizza: 'Reheat pizza for a crisp base in a few minutes.',
      tofu: 'Press tofu first, then it turns crisp outside.',
      potato: 'Dry the potatoes before they go in, for a crisp skin.',
    };
    if (!foodName) return 'Leave space between the pieces. Hot air must move around the food.';
    const lower = foodName.toLowerCase();
    for (const key in tips) {
      if (lower.includes(key)) return tips[key];
    }
    return 'Leave space between the pieces. Hot air must move around the food.';
  }

  // Recent and favorite foods, kept in the browser.
  useEffect(() => {
    const stored = localStorage.getItem('airfryer_food_history');
    if (stored) {
      try {
        setFoodHistory(JSON.parse(stored));
      } catch {
        // A broken saved list is not worth a crash.
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('airfryer_food_history', JSON.stringify(foodHistory));
  }, [foodHistory]);

  const addFoodToHistory = useCallback((name: string, favorite = false) => {
    setFoodHistory(prev => {
      let filtered = prev.filter(f => f.name.toLowerCase() !== name.toLowerCase());
      filtered = [{name, favorite}, ...filtered];
      if (favorite) {
        filtered = [
          {name, favorite: true},
          ...filtered.filter(f => f.name.toLowerCase() !== name.toLowerCase()),
        ];
      }
      const favorites = filtered.filter(f => f.favorite);
      const recents = filtered.filter(f => !f.favorite).slice(0, 10 - favorites.length);
      return [...favorites, ...recents];
    });
  }, []);

  useEffect(() => {
    if (cookingInfo?.foodName) addFoodToHistory(cookingInfo.foodName);
  }, [cookingInfo, addFoodToHistory]);

  const toggleFavorite = useCallback((name: string) => {
    setFoodHistory(prev =>
      prev.map(f => (f.name === name ? {...f, favorite: !f.favorite} : f))
    );
  }, []);

  // Keep the latest text and the latest search function, for speech input.
  useEffect(() => {
    manualNameRef.current = manualFoodName;
  }, [manualFoodName]);

  const resetTimerState = useCallback(() => {
    setTimerActive(false);
    setTimerSeconds(null);
    setTimerTotalSeconds(null);
  }, []);

  // Common foods answer at once from the built-in cookbook.
  const showQuickRecipe = useCallback(
    (name: string) => {
      const recipe = getQuickRecipe(name, {quantityType, quantityValue, foodState});
      if (!recipe) return false;
      setCookingInfo(recipe);
      setIdentificationError(null);
      return true;
    },
    [quantityType, quantityValue, foodState]
  );

  // Pick a recent or favorite food, or a quick pick.
  const handleHistoryClick = useCallback(
    async (name: string) => {
      setManualFoodName(name);
      setImageUrl(null);
      setIdentificationError(null);
      resetTimerState();
      if (showQuickRecipe(name)) return;

      setIsLoadingInstructions(true);
      setCookingInfo(null);
      try {
        const result = await generateCookingInstructions({
          foodName: name,
          quantityType,
          quantityValue,
          foodState,
        });
        setCookingInfo({
          foodName: name,
          cookingTimeMinutes: parseMinutes(result.cookingTime),
          timeLabel: `${result.cookingTime} min`,
          cookingTemperatureCelsius: result.cookingTemperatureCelsius,
          identificationConfidence: 100,
          calorieEstimate: result.calorieEstimate,
          menuSuggestions: result.menuSuggestions,
          drinkSuggestion: result.drinkSuggestion,
          guidance: result.guidance,
          safeInternalTemperatureCelsius: result.safeInternalTemperatureCelsius,
          source: 'ai',
        });
      } catch (e: any) {
        setIdentificationError(friendlyError(e.message));
        toast({
          title: 'No answer this time',
          description: 'The AI cookbook did not answer. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsLoadingInstructions(false);
      }
    },
    [quantityType, quantityValue, foodState, showQuickRecipe, resetTimerState]
  );

  // The browse panel shows groups, or the matches for a search.
  const cookbookList: {label: string; entries: CookbookEntry[]}[] = cookbookQuery.trim()
    ? [{label: 'Matches', entries: searchCookbook(cookbookQuery)}]
    : cookbookGroups;

  // Photo is shrunk in the browser, so a smaller photo goes to the model.
  const shrinkImage = useCallback((dataUrl: string, maxSide = 768): Promise<string> => {
    return new Promise(resolve => {
      const img = new window.Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          resolve(dataUrl);
          return;
        }
        context.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }, []);

  const handleImageUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onloadend = async () => {
        setImageUrl(await shrinkImage(reader.result as string));
        setCookingInfo(null);
        setManualFoodName('');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },
    [shrinkImage]
  );

  const startCamera = useCallback(
    async (deviceId?: string) => {
      if (isCameraInitializing) return;
      setIsCameraInitializing(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId ? {deviceId: {exact: deviceId}} : {facingMode: 'environment'},
        });
        streamRef.current?.getTracks().forEach(track => track.stop());
        setMediaStream(stream);
        setCurrentDeviceId(
          stream.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId ?? null
        );
        setHasCameraPermission(true);
        const devices = await navigator.mediaDevices.enumerateDevices();
        setVideoDevices(devices.filter(device => device.kind === 'videoinput'));
      } catch {
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera not available',
          description: 'Allow camera access in your browser, or upload a photo instead.',
        });
      } finally {
        setIsCameraInitializing(false);
      }
    },
    [isCameraInitializing]
  );

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    setMediaStream(null);
  }, []);

  // Keep the video element in step with the stream.
  useEffect(() => {
    streamRef.current = mediaStream;
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    }
  }, [mediaStream]);

  // Stop the camera when the page closes.
  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  const switchCamera = useCallback(() => {
    if (videoDevices.length < 2) return;
    const index = videoDevices.findIndex(device => device.deviceId === currentDeviceId);
    const next = videoDevices[(index + 1) % videoDevices.length];
    startCamera(next.deviceId);
  }, [videoDevices, currentDeviceId, startCamera]);

  const takeSnapshot = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
    setImageUrl(await shrinkImage(canvas.toDataURL('image/png')));
    setCookingInfo(null);
    setManualFoodName('');
    stopCamera();
  }, [shrinkImage, stopCamera]);

  const handleUnifiedGetInstructions = useCallback(async (foodNameOverride?: string) => {
    const foodName = (foodNameOverride ?? manualFoodName).trim();
    if (!foodName && !imageUrl) {
      toast({
        title: 'Add your food',
        description: 'Type a food name or add a photo first.',
      });
      return;
    }
    resetTimerState();
    setIdentificationError(null);

    // A common food needs no wait.
    if (foodName && showQuickRecipe(foodName)) return;

    setIsLoadingInstructions(true);
    setCookingInfo(null);
    try {
      if (foodName) {
        const result = await generateCookingInstructions({
          foodName,
          quantityType,
          quantityValue,
          foodState,
        });
        setCookingInfo({
          foodName,
          cookingTimeMinutes: parseMinutes(result.cookingTime),
          timeLabel: `${result.cookingTime} min`,
          cookingTemperatureCelsius: result.cookingTemperatureCelsius,
          identificationConfidence: 100,
          calorieEstimate: result.calorieEstimate,
          menuSuggestions: result.menuSuggestions,
          drinkSuggestion: result.drinkSuggestion,
          guidance: result.guidance,
          safeInternalTemperatureCelsius: result.safeInternalTemperatureCelsius,
          source: 'ai',
        });
      } else if (imageUrl) {
        const result = await identifyFood({
          photoUrl: imageUrl,
          quantityType,
          quantityValue,
          foodState,
        });
        if (result && 'foodName' in result && result.foodName) {
          setCookingInfo({...result, timeLabel: `${result.cookingTimeMinutes} min`, source: 'photo'});
        } else {
          setIdentificationError(
            friendlyError((result as any)?.message) ||
              'Could not see the food. Try a photo with more light and a closer view.'
          );
          toast({
            title: 'Identification failed',
            description: 'Please try another photo.',
            variant: 'destructive',
          });
        }
      }
    } catch (e: any) {
      setIdentificationError(friendlyError(e.message));
      toast({
        title: 'No answer this time',
        description: 'The AI cookbook did not answer. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingInstructions(false);
    }
  }, [
    manualFoodName,
    imageUrl,
    quantityType,
    quantityValue,
    foodState,
    showQuickRecipe,
    resetTimerState,
  ]);

  // Speech input calls the newest version of the search.
  useEffect(() => {
    searchRef.current = handleUnifiedGetInstructions;
  }, [handleUnifiedGetInstructions]);

  // A cookbook answer follows the amount and state at once.
  useEffect(() => {
    if (!cookingInfo || cookingInfo.source !== 'cookbook' || !cookingInfo.matchName) return;
    const next = getQuickRecipe(cookingInfo.matchName, {quantityType, quantityValue, foodState});
    if (next) setCookingInfo(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantityType, quantityValue, foodState]);

  const handleRestart = useCallback(() => {
    setImageUrl(null);
    setCookingInfo(null);
    setIdentificationError(null);
    stopCamera();
  }, [stopCamera]);

  // Timer
  const handleStartTimer = useCallback(() => {
    if (cookingInfo?.cookingTimeMinutes) {
      const total = cookingInfo.cookingTimeMinutes * 60;
      setTimerSeconds(total);
      setTimerTotalSeconds(total);
      setTimerActive(true);
    }
  }, [cookingInfo]);

  const handleAdjustTimer = useCallback(
    (delta: number) => {
      const base =
        timerSeconds ?? (cookingInfo?.cookingTimeMinutes ? cookingInfo.cookingTimeMinutes * 60 : 0);
      const nextSeconds = Math.max(0, base + delta);
      setTimerSeconds(nextSeconds);
      setTimerTotalSeconds(Math.max(nextSeconds, 1));
      if (nextSeconds === 0) setTimerActive(false);
    },
    [timerSeconds, cookingInfo]
  );

  const handlePauseTimer = useCallback(() => setTimerActive(false), []);

  const handleResumeTimer = useCallback(() => {
    if (timerSeconds && timerSeconds > 0) setTimerActive(true);
  }, [timerSeconds]);

  const handleResetTimer = useCallback(() => {
    setTimerActive(false);
    const total = cookingInfo?.cookingTimeMinutes ? cookingInfo.cookingTimeMinutes * 60 : null;
    setTimerSeconds(total);
    setTimerTotalSeconds(total);
  }, [cookingInfo]);

  useEffect(() => {
    if (timerActive && timerSeconds && timerSeconds > 0) {
      timerInterval.current = setInterval(() => {
        setTimerSeconds(prev => (prev !== null ? prev - 1 : null));
      }, 1000);
    } else if (!timerActive && timerInterval.current) {
      clearInterval(timerInterval.current);
    }
    return () => {
      if (timerInterval.current) clearInterval(timerInterval.current);
    };
  }, [timerActive, timerSeconds]);

  useEffect(() => {
    if (timerActive && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [timerActive]);

  useEffect(() => {
    if (timerSeconds === 0) {
      setTimerActive(false);
      if (timerAudioRef.current) {
        timerAudioRef.current.currentTime = 0;
        timerAudioRef.current.play().catch(() => {});
      }
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Air Fryer Timer', {
          body: 'Your cooking timer is done!',
          icon: '/airfryerlogo.png',
        });
      }
    }
  }, [timerSeconds]);

  const getShareMessage = () => {
    if (!cookingInfo) return '';
    let msg = `I'm cooking ${cookingInfo.foodName} in the air fryer:`;
    msg += ` ${getDisplayTime(cookingInfo)} at ${formatTemp(cookingInfo.cookingTemperatureCelsius)}.`;
    if (cookingInfo.menuSuggestions && cookingInfo.menuSuggestions.length > 0) {
      msg += ` Serve it with ${cookingInfo.menuSuggestions.join(', ')}.`;
    }
    if (cookingInfo.drinkSuggestion) {
      msg += ` Drink: ${cookingInfo.drinkSuggestion}.`;
    }
    msg += `\n#AirFry\nLink: airfry.netlify.app`;
    return msg;
  };

  const handleShareClick = () => {
    setShareMessage(getShareMessage());
    setShareOpen(true);
  };

  const handleFacebookShare = async () => {
    await navigator.clipboard.writeText(shareMessage);
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      'https://airfry.netlify.app/'
    )}`;
    window.open(url, '_blank');
    toast({
      title: 'Copied! Ready to share',
      description:
        'Facebook does not allow apps to fill in the post. Click in the Facebook post box and paste the message.',
    });
    setShareOpen(false);
  };

  const handleWhatsAppShare = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`, '_blank');
    setShareOpen(false);
  };

  const handleCopyShare = async () => {
    await navigator.clipboard.writeText(shareMessage);
    toast({title: 'Copied!', description: 'Message copied to your clipboard.'});
    setShareOpen(false);
  };

  // Speech to text
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) return;
    if (recognitionRef.current) return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.lang = 'en-US';
    recognitionRef.current.interimResults = false;
    recognitionRef.current.maxAlternatives = 1;
    recognitionRef.current.continuous = false;
    recognitionRef.current.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      const next = manualNameRef.current ? manualNameRef.current + ' ' + transcript : transcript;
      manualNameRef.current = next;
      spokenNameRef.current = next;
      setManualFoodName(next);
    };
    recognitionRef.current.onend = () => {
      setIsListening(false);
      // The user stopped talking: search with what they said.
      const spoken = spokenNameRef.current.trim();
      spokenNameRef.current = '';
      if (spoken) searchRef.current(spoken);
    };
    recognitionRef.current.onerror = () => {
      setIsListening(false);
      spokenNameRef.current = '';
    };
  }, []);

  const handleMicClick = () => {
    if (!recognitionRef.current) {
      toast({
        title: 'Voice is not available',
        description: 'This browser does not support speech input. Please type the food name.',
      });
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const stateGuidance =
    foodState === 'frozen'
      ? 'Frozen food needs more time. No defrosting.'
      : foodState === 'chilled'
        ? 'Chilled food cooks a little faster than frozen.'
        : foodState === 'precooked'
          ? 'Pre-cooked food needs heat through only.'
          : 'Fresh food cooks in the standard time.';

  const sourceLabel =
    cookingInfo?.source === 'photo'
      ? 'From your photo'
      : cookingInfo?.source === 'ai'
        ? 'From the AI cookbook'
        : 'Instant cookbook';

  const progress = (() => {
    if (timerSeconds === null) return 0;
    const total = timerTotalSeconds ?? timerSeconds;
    if (!total) return 0;
    return Math.max(0, Math.min(100, ((total - timerSeconds) / total) * 100));
  })();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-4 sm:px-6">
      <audio ref={timerAudioRef} src="/timer-done.mp3" preload="auto" />

      {/* Hero */}
      <section className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
            <Flame className="h-3.5 w-3.5" /> Air fryer assistant
          </span>
          <h1 className="mt-3 text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl">
            Crisp food,{' '}
            <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-400 bg-clip-text text-transparent">
              first time
            </span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Add a photo or type a food. Get the time, the temperature, sides and a timer.
            Common foods answer at once from the built-in cookbook.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <BookOpen className="h-3.5 w-3.5 text-primary" /> {cookbookSize} foods, no wait
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <Clock className="h-3.5 w-3.5 text-primary" /> Save recipes and favorites
          </span>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="rounded-full">
                <Info className="h-4 w-4" /> How it works
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>How to use Air Fry Tool</DialogTitle>
                <DialogDescription>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-left text-sm">
                    <li>Add a clear photo, or type the food name.</li>
                    <li>Set the amount and the state: fresh, frozen, chilled or pre-cooked.</li>
                    <li>Press Get time and temperature.</li>
                    <li>Start the timer, then flip or shake the food when it tells you to.</li>
                  </ol>
                  <div className="mt-4 rounded-xl bg-muted/60 p-3 text-left text-xs">
                    Common foods use the built-in cookbook and answer at once. Other foods and
                    photos use AI, which can take up to a minute.
                  </div>
                  <div className="mt-4 text-center text-xs font-semibold text-muted-foreground">
                    Creator: Craig Heggie
                    <span className="block">
                      © {new Date().getFullYear()} Craig Heggie. All rights reserved.
                    </span>
                  </div>
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        {/* Step 1: photo */}
        <section className="rounded-3xl border border-border/60 bg-card/70 p-4 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Camera className="h-4 w-4 text-primary" /> Step 1 · Photo
            </h2>
            <span className="text-[11px] text-muted-foreground">Optional</span>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border/70 bg-muted/40">
            {imageUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="Your food" className="h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex gap-2 bg-gradient-to-t from-black/70 to-transparent p-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" /> Change
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-full"
                    onClick={handleRestart}
                  >
                    <RotateCcw className="h-4 w-4" /> Remove
                  </Button>
                </div>
              </>
            ) : mediaStream ? (
              <>
                <video
                  ref={videoRef}
                  className={`h-full w-full object-cover ${isCameraInitializing ? 'opacity-50' : ''}`}
                  autoPlay
                  muted
                  playsInline
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-3">
                  <Button size="sm" variant="secondary" className="rounded-full" onClick={takeSnapshot}>
                    <Camera className="h-4 w-4" /> Take photo
                  </Button>
                  <div className="flex gap-2">
                    {videoDevices.length > 1 && (
                      <Button
                        size="icon"
                        variant="secondary"
                        onClick={switchCamera}
                        aria-label="Switch camera"
                        className="rounded-full"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={stopCamera}
                      aria-label="Stop camera"
                      className="rounded-full"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="rounded-2xl bg-primary/10 p-4 text-primary">
                  <Camera className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-sm font-bold">Show us the food</p>
                  <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    A close, bright photo gives a better answer. You can skip this and type the
                    name instead.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-full bg-gradient-to-r from-orange-500 to-amber-500 font-semibold shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-amber-600"
                  >
                    <Upload className="h-4 w-4" /> Upload photo
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-full"
                    onClick={() => startCamera()}
                    disabled={isCameraInitializing}
                  >
                    {isCameraInitializing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                    Use camera
                  </Button>
                </div>
                {hasCameraPermission === false && (
                  <p className="text-[11px] text-muted-foreground">
                    The camera is blocked. Upload a photo instead.
                  </p>
                )}
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            id="photoUrl"
            name="photoUrl"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-primary" /> Photo is shrunk on your device before
            the scan.
          </p>
        </section>

        {/* Step 2: food and amount */}
        <section className="flex flex-col gap-4 rounded-3xl border border-border/60 bg-card/70 p-4 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-5">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Utensils className="h-4 w-4 text-primary" /> Step 2 · Food and amount
          </h2>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="food-name" className="text-sm font-semibold">
                What are you cooking?
              </label>
              <span className="text-[11px] text-muted-foreground">Type or speak</span>
            </div>
            <div className="relative">
              <Textarea
                id="food-name"
                value={manualFoodName}
                onChange={e => setManualFoodName(e.target.value)}
                placeholder="e.g. chicken wings"
                rows={2}
                className="min-h-[56px] resize-none rounded-xl bg-background/80 pr-24 text-base"
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant={isListening ? 'default' : 'ghost'}
                  onClick={handleMicClick}
                  aria-label={isListening ? 'Stop listening' : 'Speak the food name'}
                  className={`h-9 w-9 rounded-lg ${isListening ? 'animate-pulse' : ''}`}
                >
                  <Mic className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setManualFoodName('')}
                  aria-label="Clear the food name"
                  disabled={!manualFoodName}
                  className="h-9 w-9 rounded-lg"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {isListening && (
              <p className="mt-1.5 text-xs font-semibold text-primary">Listening… speak now.</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Amount
              </span>
              <div className="flex overflow-hidden rounded-full border border-border bg-muted/60 p-1">
                {(['count', 'weight'] as QuantityType[]).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setQuantityType(type)}
                    aria-pressed={quantityType === type}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      quantityType === type
                        ? 'bg-background text-foreground shadow'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {type === 'count' ? 'Pieces' : 'Grams'}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={quantityValue}
                  onChange={e => setQuantityValue(e.target.value)}
                  placeholder={quantityType === 'count' ? 'e.g. 8' : 'e.g. 500'}
                  aria-label="Amount"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <span className="w-10 text-xs text-muted-foreground">
                  {quantityType === 'count' ? 'pcs' : 'g'}
                </span>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                State
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {stateOptions.map(option => (
                  <button
                    key={option.value}
                    type="button"
                    id={`state-${option.value}`}
                    onClick={() => setFoodState(option.value)}
                    aria-pressed={foodState === option.value}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                      foodState === option.value
                        ? 'border-primary/60 bg-primary/15 text-primary'
                        : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <Info className="mt-px h-3.5 w-3.5 shrink-0 text-primary" />
            {stateGuidance}
          </p>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick picks
              </span>
              <Dialog open={cookbookOpen} onOpenChange={open => { setCookbookOpen(open); if (!open) setCookbookQuery(''); }}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-primary transition hover:bg-primary/10"
                  >
                    <BookOpen className="h-3.5 w-3.5" /> All {cookbookSize}
                  </button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>The cookbook</DialogTitle>
                    <DialogDescription>
                      {cookbookSize} foods in {cookbookGroups.length} groups. Each one answers at
                      once. Times are for one layer of fresh food. Set the amount and the state above
                      before you pick, and the answer follows them.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={cookbookQuery}
                      onChange={event => setCookbookQuery(event.target.value)}
                      placeholder="Search, e.g. chips or wings"
                      aria-label="Search the cookbook"
                      className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div className="scrollbar-thin max-h-[55vh] space-y-4 overflow-y-auto pr-1">
                    {cookbookList.map(group => (
                      <div key={group.label}>
                        {group.entries.length > 0 && (
                          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            {group.label} · {group.entries.length}
                          </p>
                        )}
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {group.entries.map(entry => (
                            <button
                              key={entry.name}
                              type="button"
                              onClick={() => {
                                setCookbookOpen(false);
                                setCookbookQuery('');
                                handleHistoryClick(entry.name);
                              }}
                              aria-label={`Get cooking instructions for ${entry.name}`}
                              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-left text-sm transition hover:border-primary/50 hover:bg-primary/5"
                            >
                              <span className="font-medium">{entry.name}</span>
                              <span className="shrink-0 text-[11px] text-muted-foreground">
                                {entry.timeLabel} · {entry.tempLabel}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {cookbookQuery.trim() && cookbookList.every(group => group.entries.length === 0) && (
                      <p className="text-sm text-muted-foreground">
                        No match in the cookbook. Close this and type the food, or add a photo.
                      </p>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickPickNames.map(food => {
                const active = cookingInfo?.foodName === food;
                return (
                  <button
                    key={food}
                    type="button"
                    onClick={() => handleHistoryClick(food)}
                    disabled={isLoadingInstructions}
                    aria-label={`Get cooking instructions for ${food}`}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-primary/60 bg-primary/15 text-primary'
                        : 'border-border bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    } disabled:opacity-50`}
                  >
                    {food}
                  </button>
                );
              })}
            </div>
          </div>

          <Button
            onClick={() => handleUnifiedGetInstructions()}
            size="lg"
            className="mt-auto h-12 w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-base font-bold shadow-lg shadow-orange-500/25 transition hover:from-orange-600 hover:to-amber-600"
            disabled={(!imageUrl && !manualFoodName.trim()) || isLoadingInstructions}
          >
            {isLoadingInstructions ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {imageUrl && !manualFoodName.trim() ? 'Reading your photo…' : 'Searching…'}
              </>
            ) : (
              <>
                <Search className="h-5 w-5" /> Get time and temperature
              </>
            )}
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            Common foods answer at once. New foods and photos use AI, which can take up to a
            minute.
          </p>
        </section>
      </div>

      {/* History and favorites */}
      {foodHistory.length > 0 && (
        <section className="mt-5 rounded-3xl border border-border/60 bg-card/70 p-4 shadow-lg shadow-black/5 backdrop-blur-xl sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <History className="h-4 w-4 text-primary" /> Recent and favorite
          </h2>
          <div className="flex flex-wrap gap-2">
            {foodHistory.slice(0, 10).map(f => (
              <div
                key={f.name}
                className="flex items-center gap-1 rounded-full border border-border bg-background/60 pl-3 pr-1 text-sm transition hover:border-primary/40"
              >
                <button
                  type="button"
                  onClick={() => handleHistoryClick(f.name)}
                  className="py-1.5 font-medium"
                  aria-label={`Get instructions for ${f.name}`}
                >
                  {f.name}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(f.name)}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-primary"
                  aria-label={f.favorite ? `Remove ${f.name} from favorites` : `Add ${f.name} to favorites`}
                >
                  {f.favorite ? (
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ) : (
                    <StarOff className="h-4 w-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Result */}
      <section className="mt-5 rounded-3xl border border-border/60 bg-card/70 p-4 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <ChefHat className="h-4 w-4 text-primary" /> Step 3 · Your result
          </h2>
          {cookingInfo && (
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                {sourceLabel}
              </span>
              <Button size="sm" variant="outline" className="rounded-full" onClick={handleShareClick}>
                <Share2 className="h-3.5 w-3.5" /> Share
              </Button>
            </div>
          )}
        </div>

        {isLoadingInstructions ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-4 py-8 text-center">
            <div className="rounded-full bg-primary/10 p-4">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
            </div>
            <div>
              <p className="text-base font-bold">
                {imageUrl && !manualFoodName.trim() ? 'Reading your photo…' : 'Checking the cookbook…'}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {imageUrl && !manualFoodName.trim()
                  ? 'The app is checking what food is in the picture. The AI can take up to a minute. Your amount and state are included.'
                  : 'The AI cookbook is working on this food. It can take up to a minute.'}
              </p>
            </div>
          </div>
        ) : identificationError ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p className="text-sm font-bold text-destructive">{identificationError}</p>
            <p className="text-xs text-muted-foreground">
              Try a closer photo with more light, or type the food name.
            </p>
            <Button variant="outline" size="sm" className="mt-2 rounded-full" onClick={handleRestart}>
              <RotateCcw className="h-4 w-4" /> Start again
            </Button>
          </div>
        ) : cookingInfo ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-2xl font-black tracking-tight sm:text-3xl">
                  {cookingInfo.foodName}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {cookingInfo.identificationConfidence !== undefined &&
                    cookingInfo.identificationConfidence !== null &&
                    cookingInfo.source !== 'cookbook' && (
                      <span className="rounded-full bg-muted px-2 py-0.5">
                        Confidence {cookingInfo.identificationConfidence}%
                      </span>
                    )}
                  {quantityValue && (
                    <span className="rounded-full bg-muted px-2 py-0.5">
                      {quantityValue} {quantityType === 'count' ? 'pcs' : 'g'}
                    </span>
                  )}
                  <span className="rounded-full bg-muted px-2 py-0.5 capitalize">{foodState}</span>
                </div>
              </div>
            </div>

            <div
              className={`grid grid-cols-2 gap-3 ${
                typeof cookingInfo.safeInternalTemperatureCelsius === 'number'
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-3'
              }`}
            >
              <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 to-primary/5 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                  <Clock className="h-3.5 w-3.5" /> Time
                </div>
                <div className="mt-1 font-mono text-2xl font-black tracking-tight">
                  {getDisplayTime(cookingInfo)}
                </div>
                <button
                  type="button"
                  onClick={handleStartTimer}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                >
                  <Timer className="h-3 w-3" /> Start timer
                </button>
              </div>

              <div className="rounded-2xl border border-border bg-muted/40 p-3">
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-primary" /> Temp
                  </span>
                  <button
                    type="button"
                    onClick={() => setUnit(unit === 'C' ? 'F' : 'C')}
                    className="rounded-full border border-border px-2 py-0.5 text-[10px] font-bold text-foreground"
                    aria-label={`Show temperature in degrees ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`}
                  >
                    °{unit}
                  </button>
                </div>
                <div className="mt-1 font-mono text-2xl font-black tracking-tight">
                  {formatTemp(cookingInfo.cookingTemperatureCelsius)}
                </div>
                <button
                  type="button"
                  onClick={() => setUnit(unit === 'C' ? 'F' : 'C')}
                  className="mt-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  Switch to °{unit === 'C' ? 'F' : 'C'}
                </button>
              </div>

              <div className="rounded-2xl border border-border bg-muted/40 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" /> Calories
                </div>
                <div className="mt-1 font-mono text-2xl font-black tracking-tight">
                  {cookingInfo.calorieEstimate ?? '—'}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">per serving, approx.</div>
              </div>

              {typeof cookingInfo.safeInternalTemperatureCelsius === 'number' && (
                <div className="rounded-2xl border border-border bg-muted/40 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-primary" /> Inside
                  </div>
                  <div className="mt-1 font-mono text-2xl font-black tracking-tight">
                    {formatTemp(cookingInfo.safeInternalTemperatureCelsius)}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">safe to serve</div>
                </div>
              )}
            </div>

            {cookingInfo.guidance && (
              <div className="flex gap-2.5 rounded-2xl border border-primary/25 bg-primary/5 p-3">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-sm leading-relaxed">{cookingInfo.guidance}</p>
              </div>
            )}

            {/* Timer */}
            {timerSeconds !== null && (
              <div className="rounded-2xl border border-border bg-muted/40 p-4">
                <div className="flex flex-col items-center gap-3">
                  <div
                    className={`font-mono text-5xl font-black tabular-nums tracking-tight ${
                      timerSeconds === 0 ? 'text-emerald-500' : 'text-foreground'
                    }`}
                    role="timer"
                    aria-live="polite"
                  >
                    {`${Math.floor(timerSeconds / 60)
                      .toString()
                      .padStart(2, '0')}:${(timerSeconds % 60).toString().padStart(2, '0')}`}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-border/70">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                      style={{width: `${progress}%`}}
                    />
                  </div>
                  {timerSeconds === 0 ? (
                    <p className="text-sm font-bold text-emerald-500">Time is up. Check the food.</p>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {timerActive ? (
                        <Button size="sm" variant="outline" className="rounded-full" onClick={handlePauseTimer}>
                          <Pause className="h-4 w-4" /> Pause
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="rounded-full" onClick={handleResumeTimer}>
                          <Play className="h-4 w-4" /> Resume
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => handleAdjustTimer(-60)}
                        aria-label="Subtract one minute"
                      >
                        <Minus className="h-4 w-4" /> 1 min
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => handleAdjustTimer(60)}
                        aria-label="Add one minute"
                      >
                        <Plus className="h-4 w-4" /> 1 min
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={handleResetTimer}
                      >
                        Reset
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {cookingInfo.menuSuggestions && cookingInfo.menuSuggestions.length > 0 && (
                <div className="rounded-2xl border border-border bg-muted/40 p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Utensils className="h-3.5 w-3.5 text-primary" /> Serve it with
                  </h4>
                  <ul className="space-y-1 text-sm">
                    {cookingInfo.menuSuggestions.map((item, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {cookingInfo.drinkSuggestion && (
                <div className="rounded-2xl border border-border bg-muted/40 p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> Drink pairing
                  </h4>
                  <p className="text-sm">{cookingInfo.drinkSuggestion}</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border/70 bg-background/50 p-3 text-center text-xs text-muted-foreground">
              <span className="font-bold text-foreground">Tip: </span>
              {getCookingTip(cookingInfo.foodName)}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 py-2 sm:grid-cols-3">
            {[
              {
                icon: <Camera className="h-5 w-5" />,
                title: 'Add the food',
                text: 'Use a photo or type the name.',
              },
              {
                icon: <Utensils className="h-5 w-5" />,
                title: 'Set amount and state',
                text: 'Frozen food gets more time.',
              },
              {
                icon: <Timer className="h-5 w-5" />,
                title: 'Cook and time it',
                text: 'Start the timer and follow the steps.',
              },
            ].map(step => (
              <div
                key={step.title}
                className="rounded-2xl border border-dashed border-border bg-background/40 p-4 text-center"
              >
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {step.icon}
                </div>
                <p className="text-sm font-bold">{step.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Share dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share your meal</DialogTitle>
            <DialogDescription>Pick where you want to share it.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button variant="secondary" className="rounded-full" onClick={() => setSharePlatform('facebook')}>
              Share on Facebook
            </Button>
            <Button variant="secondary" className="rounded-full" onClick={() => setSharePlatform('whatsapp')}>
              Share on WhatsApp
            </Button>
            <Button variant="outline" className="rounded-full" onClick={handleCopyShare}>
              <Copy className="h-4 w-4" /> Copy to clipboard
            </Button>
          </div>
          {sharePlatform && (
            <div className="mt-3">
              <div className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Message
              </div>
              <textarea
                className="w-full rounded-lg border border-border bg-background p-2 text-sm"
                rows={5}
                value={shareMessage}
                onChange={e => setShareMessage(e.target.value)}
              />
              <div className="mt-2 flex gap-2">
                <Button
                  className="rounded-full"
                  onClick={sharePlatform === 'facebook' ? handleFacebookShare : handleWhatsAppShare}
                >
                  {sharePlatform === 'facebook' ? 'Approve and share' : 'Send to WhatsApp'}
                </Button>
                <Button variant="ghost" className="rounded-full" onClick={() => setSharePlatform(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
