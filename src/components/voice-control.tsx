
'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Pause, Play, Square, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

type VoiceControlProps = {
  steps: string[];
};

// Check for browser support at the module level.
const SpeechRecognition =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;
const speechSynthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;

export function VoiceControl({ steps }: VoiceControlProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Effect for initialization and cleanup
  useEffect(() => {
    if (SpeechRecognition && speechSynthesis) {
      setIsSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => {
        setIsListening(false);
        // Automatically restart recognition if it was active
        if (isPlaying && !isPaused) {
          try {
            recognition.start();
          } catch(e) {
            console.error("Recognition restart failed:", e);
          }
        }
      };

      recognition.onerror = (event) => {
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError(`Speech recognition error: ${event.error}. Voice control may not work.`);
          handleStop();
        }
      };

      recognition.onresult = (event) => {
        const command = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
        handleVoiceCommand(command);
      };
      
      recognitionRef.current = recognition;
    }

    return () => {
      speechSynthesis?.cancel();
      recognitionRef.current?.abort();
    };
  }, []);

  const playStep = (index: number) => {
    if (index >= steps.length || !speechSynthesis) {
      setIsFinished(true);
      handleStop();
      return;
    }
    
    speechSynthesis.cancel(); // Clear any previous utterances
    const utterance = new SpeechSynthesisUtterance(steps[index]);

    utterance.onend = () => {
      // Use a timeout to create a natural pause between steps
      setTimeout(() => {
         // Check if we are still in a playing state before advancing
        if (isPlaying && !isPaused) {
          setCurrentStepIndex(prev => prev + 1);
        }
      }, 1000); // 1-second pause
    };
    
    utterance.onerror = (event) => {
        if (event.error !== 'interrupted' && event.error !== 'canceled') {
             setError('An error occurred during speech playback.');
        }
    };
    
    speechSynthesis.speak(utterance);
  };
  
  // This effect triggers playback when the step index changes
  useEffect(() => {
    if (isPlaying && !isPaused && currentStepIndex < steps.length) {
      playStep(currentStepIndex);
    }
  }, [isPlaying, isPaused, currentStepIndex]);


  const handleStart = async () => {
    setError(null);
    setIsFinished(false);
    
    try {
        const permissionStatus = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        if (permissionStatus.state === 'denied') {
            setError('Microphone access is denied. Please enable it in your browser settings.');
            return;
        }
    } catch(e) {
       // Silently fail if permission query is not supported
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
        setIsPlaying(true);
        setIsPaused(false);
        setCurrentStepIndex(0); // Start from the beginning
      } catch (e) {
        // This can happen if recognition is already starting
        console.error("Recognition start failed:", e);
      }
    }
  };

  const handleStop = () => {
    setIsPlaying(false);
    setIsPaused(false);
    speechSynthesis?.cancel();
    recognitionRef.current?.stop();
    setCurrentStepIndex(0);
    setIsFinished(false);
  };
  
  const handlePause = () => {
    setIsPaused(true);
    speechSynthesis?.pause();
    recognitionRef.current?.stop(); // Pause listening
  };

  const handleResume = () => {
    setIsPaused(false);
    speechSynthesis?.resume();
    if (recognitionRef.current && isPlaying) {
      recognitionRef.current.start(); // Resume listening
    }
  };

  const handleVoiceCommand = (command: string) => {
     if (command.includes('pause')) {
      handlePause();
    } else if (command.includes('play') || command.includes('resume')) {
      handleResume();
    } else if (command.includes('stop')) {
      handleStop();
    }
  };
  
  if (!isSupported) {
    return (
      <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-center">
        <p className="font-bold">⚠ Your browser does not support voice commands and speech features.</p>
        <p>We recommend using Google Chrome for the best experience.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 p-3 rounded-lg bg-muted/50 border">
         {!isPlaying ? (
             <Button onClick={handleStart} className="gap-2">
                <Mic className="w-5 h-5" />
                Start Voice Control
            </Button>
        ) : (
          <>
            <Button onClick={handleStop} variant="destructive" className="gap-2">
                <Square className="w-5 h-5" />
                Stop
            </Button>
            {isPaused ? (
               <Button onClick={handleResume} variant="outline" className="gap-2">
                  <Play className="w-5 h-5" />
                  Resume
              </Button>
            ) : (
              <Button onClick={handlePause} variant="outline" className="gap-2">
                  <Pause className="w-5 h-5" />
                  Pause
              </Button>
            )}
          </>
        )}
        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-grow">
            {isListening && <Mic className="w-5 h-5 text-primary animate-pulse" />}
            <span>{isListening ? 'Listening…' : 'Voice control is off.'}</span>
        </div>
      </div>
      
       {error && (
         <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {error}
         </div>
       )}

       <div className="prose prose-sm max-w-none text-muted-foreground">
        <ol className="list-decimal list-outside space-y-4 pl-5">
            {steps.map((step, index) => (
            <li
                key={index}
                className={cn(
                  'p-3 rounded-md transition-all duration-300',
                  isPlaying && !isPaused && index === currentStepIndex && 'bg-primary/10 border border-primary/50 text-foreground ring-2 ring-primary/30',
                  isFinished && 'opacity-70'
                )}
            >
                {step}
            </li>
            ))}
        </ol>
      </div>

       {isFinished && (
        <div className="p-4 mt-4 rounded-lg bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 text-center font-semibold">
          ✅ All recipe steps have been completed.
        </div>
      )}
    </div>
  );
}
