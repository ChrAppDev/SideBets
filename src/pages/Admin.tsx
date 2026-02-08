import { useState, useEffect } from 'react';
import { useSeoMeta } from '@unhead/react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/useToast';
import { PROP_BET_QUESTIONS, type PropBetAnswers } from '@/lib/propBets';
import { generateKeyPair, storeKey, getStoredKey, decodeNsec, getNsecFromUrl } from '@/lib/keyManagement';
import { useSubmitAnswers, useUpdateGameConfig } from '@/hooks/useSubmitBet';
import { useGameConfig, useGameAnswers } from '@/hooks/usePropBets';
import { getPublicKey } from 'nostr-tools';
import { Skeleton } from '@/components/ui/skeleton';
import { Shield, Lock, Unlock } from 'lucide-react';

export default function Admin() {
  useSeoMeta({
    title: 'Super Bowl Prop Bets - Admin Panel',
    description: 'Manage game configuration and submit official answers',
  });

  const navigate = useNavigate();
  const { toast } = useToast();
  const [answers, setAnswers] = useState<PropBetAnswers>({});
  const [secretKey, setSecretKey] = useState<Uint8Array | null>(null);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const { mutate: submitAnswers, isPending: isSubmittingAnswers } = useSubmitAnswers();
  const { mutate: updateConfig, isPending: isUpdatingConfig } = useUpdateGameConfig();
  const { data: gameConfig, isLoading: isLoadingConfig } = useGameConfig();
  const { data: existingAnswers, isLoading: isLoadingAnswers } = useGameAnswers();

  // Initialize or load admin key
  useEffect(() => {
    const urlNsec = getNsecFromUrl();
    const storedNsec = getStoredKey();
    const nsecToUse = urlNsec || storedNsec;

    if (nsecToUse) {
      try {
        const sk = decodeNsec(nsecToUse);
        const pk = getPublicKey(sk);
        setSecretKey(sk);
        setPublicKey(pk);
        storeKey(nsecToUse);
      } catch (error) {
        console.error('Invalid key:', error);
        generateNewAdminKey();
      }
    } else {
      generateNewAdminKey();
    }
  }, []);

  // Load existing config and answers
  useEffect(() => {
    if (gameConfig) {
      setIsLocked(gameConfig.locked);
    }
  }, [gameConfig]);

  useEffect(() => {
    if (existingAnswers) {
      setAnswers(existingAnswers);
    }
  }, [existingAnswers]);

  const generateNewAdminKey = () => {
    const keyPair = generateKeyPair();
    setSecretKey(keyPair.secretKey);
    setPublicKey(keyPair.publicKey);
    storeKey(keyPair.nsec);

    // If no admin exists yet, set up initial config
    if (!gameConfig?.admin) {
      toast({
        title: 'Admin key generated',
        description: 'You are now the admin for this game. Save your link to access admin panel later.',
      });
    }
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitAnswers = () => {
    if (!secretKey) {
      toast({
        title: 'Error',
        description: 'Admin key not initialized',
        variant: 'destructive',
      });
      return;
    }

    // Check if user is admin
    if (gameConfig?.admin && gameConfig.admin !== publicKey) {
      toast({
        title: 'Unauthorized',
        description: 'You are not the admin for this game',
        variant: 'destructive',
      });
      return;
    }

    // Check if at least one answer is provided
    const answeredCount = Object.keys(answers).filter(key => answers[key]).length;
    if (answeredCount === 0) {
      toast({
        title: 'No answers provided',
        description: 'Please answer at least one question before submitting.',
        variant: 'destructive',
      });
      return;
    }

    submitAnswers(
      { answers, secretKey },
      {
        onSuccess: () => {
          const unanswered = PROP_BET_QUESTIONS.filter((q) => !answers[q.id]);
          toast({
            title: 'Answers submitted!',
            description: `Published ${answeredCount} answer(s). ${unanswered.length > 0 ? `${unanswered.length} question(s) still pending.` : 'All questions answered!'}`,
          });
        },
      }
    );
  };

  const handleToggleLock = () => {
    if (!secretKey || !publicKey) {
      toast({
        title: 'Error',
        description: 'Admin key not initialized',
        variant: 'destructive',
      });
      return;
    }

    // Check if user is admin
    if (gameConfig?.admin && gameConfig.admin !== publicKey) {
      toast({
        title: 'Unauthorized',
        description: 'You are not the admin for this game',
        variant: 'destructive',
      });
      return;
    }

    const newLockState = !isLocked;

    updateConfig(
      { locked: newLockState, admin: publicKey, secretKey },
      {
        onSuccess: () => {
          setIsLocked(newLockState);
          toast({
            title: newLockState ? 'Bets locked' : 'Bets unlocked',
            description: newLockState
              ? 'Betting is now closed. Participants can no longer edit their bets.'
              : 'Betting is now open. Participants can edit their bets.',
          });
        },
      }
    );
  };

  const isAdmin = !gameConfig?.admin || gameConfig.admin === publicKey;

  if (isLoadingConfig || isLoadingAnswers) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <Skeleton className="h-12 w-3/4" />
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
        <div className="max-w-3xl mx-auto">
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              <p className="font-semibold">Unauthorized Access</p>
              <p className="text-sm mt-1">You are not the admin for this game.</p>
            </AlertDescription>
          </Alert>
          <Button onClick={() => navigate('/')}>Back to Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Shield className="h-8 w-8 text-blue-600" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Admin Panel
            </h1>
          </div>
          <p className="text-muted-foreground">
            Manage game configuration and submit official answers
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isLocked ? <Lock className="h-5 w-5" /> : <Unlock className="h-5 w-5" />}
              Game Lock Status
            </CardTitle>
            <CardDescription>
              Toggle to lock/unlock betting. When locked, participants cannot edit their bets.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-semibold">
                  {isLocked ? 'Bets are locked' : 'Bets are open'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isLocked
                    ? 'Participants cannot edit their bets'
                    : 'Participants can still submit and edit bets'}
                </p>
              </div>
              <Switch
                checked={isLocked}
                onCheckedChange={handleToggleLock}
                disabled={isUpdatingConfig}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Submit Official Answers</CardTitle>
            <CardDescription>
              Enter the correct answers as they are revealed during the game
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {PROP_BET_QUESTIONS.map((question) => (
              <div key={question.id} className="space-y-3">
                <Label className="text-base font-semibold">{question.question}</Label>
                {question.type === 'number' ? (
                  <Input
                    type="number"
                    placeholder="Enter the correct answer"
                    value={answers[question.id] || ''}
                    onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  />
                ) : (
                  <RadioGroup
                    value={answers[question.id] || ''}
                    onValueChange={(value) => handleAnswerChange(question.id, value)}
                  >
                    {question.options.map((option) => (
                      <div key={option} className="flex items-center space-x-2">
                        <RadioGroupItem value={option} id={`${question.id}-${option}`} />
                        <Label htmlFor={`${question.id}-${option}`} className="font-normal cursor-pointer">
                          {option}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button
            onClick={handleSubmitAnswers}
            disabled={isSubmittingAnswers}
            className="flex-1"
          >
            {isSubmittingAnswers ? 'Submitting...' : 'Submit Answers'}
          </Button>
          <Button variant="outline" onClick={() => navigate('/results')}>
            View Results
          </Button>
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Vibed with <a href="https://shakespeare.diy" className="underline hover:text-foreground">Shakespeare</a></p>
        </div>
      </div>
    </div>
  );
}
