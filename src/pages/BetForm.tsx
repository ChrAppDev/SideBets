import { useState, useEffect } from 'react';
import { useSeoMeta } from '@unhead/react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/useToast';
import { PROP_BET_QUESTIONS, type PropBetAnswers } from '@/lib/propBets';
import { generateKeyPair, storeKey, getStoredKey, decodeNsec, createReturnUrl, getNsecFromUrl } from '@/lib/keyManagement';
import { useSubmitBet } from '@/hooks/useSubmitBet';
import { useUserBet, useGameConfig } from '@/hooks/usePropBets';
import { getPublicKey } from 'nostr-tools';
import { Skeleton } from '@/components/ui/skeleton';
import { Copy, Check } from 'lucide-react';

export default function BetForm() {
  useSeoMeta({
    title: 'Super Bowl Prop Bets - Submit Your Picks',
    description: 'Submit your Super Bowl prop bet predictions and compete with friends!',
  });

  const navigate = useNavigate();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState<PropBetAnswers>({});
  const [secretKey, setSecretKey] = useState<Uint8Array | null>(null);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [nsec, setNsec] = useState<string | null>(null);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { mutate: submitBet, isPending: isSubmitting } = useSubmitBet();
  const { data: existingBet, isLoading: isLoadingBet } = useUserBet(publicKey || undefined);
  const { data: gameConfig, isLoading: isLoadingConfig } = useGameConfig();

  // Initialize or load key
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
        setNsec(nsecToUse);
        storeKey(nsecToUse);
      } catch (error) {
        console.error('Invalid key:', error);
        generateNewKey();
      }
    } else {
      generateNewKey();
    }
  }, []);

  // Load existing bet data
  useEffect(() => {
    if (existingBet) {
      setName(existingBet.name);
      setAnswers(existingBet.answers);
    }
  }, [existingBet]);

  const generateNewKey = () => {
    const keyPair = generateKeyPair();
    setSecretKey(keyPair.secretKey);
    setPublicKey(keyPair.publicKey);
    setNsec(keyPair.nsec);
    storeKey(keyPair.nsec);
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({
        title: 'Name required',
        description: 'Please enter your name',
        variant: 'destructive',
      });
      return;
    }

    if (!secretKey || !publicKey) {
      toast({
        title: 'Error',
        description: 'Key not initialized',
        variant: 'destructive',
      });
      return;
    }

    // Check if all questions are answered
    const unanswered = PROP_BET_QUESTIONS.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      toast({
        title: 'Incomplete answers',
        description: `Please answer all questions. Missing: ${unanswered[0].question}`,
        variant: 'destructive',
      });
      return;
    }

    submitBet(
      { name, answers, secretKey, publicKey },
      {
        onSuccess: () => {
          const url = createReturnUrl(nsec!);
          setReturnUrl(url);

          toast({
            title: 'Bet submitted!',
            description: 'Your prop bets have been saved. Save your return link to edit later.',
          });
        },
      }
    );
  };

  const copyReturnUrl = () => {
    if (returnUrl) {
      navigator.clipboard.writeText(returnUrl);
      setCopied(true);
      toast({
        title: 'Copied!',
        description: 'Return link copied to clipboard',
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isLocked = gameConfig?.locked || false;

  if (isLoadingBet || isLoadingConfig) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <Skeleton className="h-12 w-3/4" />
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
        <div className="max-w-3xl mx-auto">
          <Alert className="mb-6">
            <AlertDescription>
              Betting is now closed. The game has started and bets have been finalized.
            </AlertDescription>
          </Alert>
          <Button onClick={() => navigate('/results')}>View Results</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Super Bowl Prop Bets
          </h1>
          <p className="text-muted-foreground">
            Make your predictions and compete with friends!
          </p>
        </div>

        {returnUrl && (
          <Alert className="mb-6 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800">
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-semibold">Bet submitted successfully!</p>
                <p className="text-sm">Save this link to edit your bets later:</p>
                <div className="flex gap-2 items-center">
                  <Input value={returnUrl} readOnly className="text-xs" />
                  <Button onClick={copyReturnUrl} size="sm" variant="outline">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button onClick={() => navigate('/results')} variant="outline" size="sm">
                    View All Bets
                  </Button>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Your Information</CardTitle>
              <CardDescription>Enter your name to get started</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Prop Bet Questions</CardTitle>
              <CardDescription>Select your predictions for each question</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              {PROP_BET_QUESTIONS.map((question) => (
                <div key={question.id} className="space-y-3">
                  <Label className="text-base font-semibold">{question.question}</Label>
                  {question.type === 'number' ? (
                    <Input
                      type="number"
                      placeholder="Enter your prediction"
                      value={answers[question.id] || ''}
                      onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                      required
                    />
                  ) : (
                    <RadioGroup
                      value={answers[question.id] || ''}
                      onValueChange={(value) => handleAnswerChange(question.id, value)}
                      required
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
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Submitting...' : existingBet ? 'Update Bets' : 'Submit Bets'}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/results')}>
              View Results
            </Button>
          </div>
        </form>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Vibed with <a href="https://shakespeare.diy" className="underline hover:text-foreground">Shakespeare</a></p>
        </div>
      </div>
    </div>
  );
}
