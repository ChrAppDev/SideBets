import { useSeoMeta } from '@unhead/react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { usePropBets, useGameConfig, useGameAnswers } from '@/hooks/usePropBets';
import { PROP_BET_QUESTIONS, type PropBetAnswers } from '@/lib/propBets';
import { Skeleton } from '@/components/ui/skeleton';
import { Trophy, Medal } from 'lucide-react';

interface ScoredBet {
  name: string;
  pubkey: string;
  score: number;
  tiebreakerDiff: number;
  answers: PropBetAnswers;
}

export default function Results() {
  useSeoMeta({
    title: 'Super Bowl Prop Bets - Results & Leaderboard',
    description: 'View all prop bet submissions and see who is winning!',
  });

  const navigate = useNavigate();
  const { data: bets, isLoading: isLoadingBets } = usePropBets();
  const { data: gameConfig, isLoading: isLoadingConfig } = useGameConfig();
  const { data: answers, isLoading: isLoadingAnswers } = useGameAnswers();

  const isLocked = gameConfig?.locked || false;
  const hasAnswers = !!answers;

  // Calculate scores and total answered questions
  const answeredQuestionsCount = answers 
    ? PROP_BET_QUESTIONS.filter(q => q.id !== 'tiebreaker' && answers[q.id]).length 
    : 0;

  const scoredBets: ScoredBet[] = (bets || []).map((bet) => {
    let score = 0;
    let tiebreakerDiff = 999999;

    if (answers) {
      PROP_BET_QUESTIONS.forEach((question) => {
        if (question.id === 'tiebreaker') {
          // Calculate tiebreaker difference only if answer exists
          if (answers[question.id]) {
            const userAnswer = parseFloat(bet.answers[question.id] || '0');
            const correctAnswer = parseFloat(answers[question.id] || '0');
            tiebreakerDiff = Math.abs(userAnswer - correctAnswer);
          }
        } else {
          // Check if answer is correct (only count if official answer exists)
          if (answers[question.id] && bet.answers[question.id] === answers[question.id]) {
            score++;
          }
        }
      });
    }

    return {
      name: bet.name,
      pubkey: bet.pubkey,
      score,
      tiebreakerDiff,
      answers: bet.answers,
    };
  });

  // Sort by score (descending), then by tiebreaker difference (ascending)
  scoredBets.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.tiebreakerDiff - b.tiebreakerDiff;
  });

  if (isLoadingBets || isLoadingConfig || isLoadingAnswers) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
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

  const getRankIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-5 w-5 text-yellow-500" />;
    if (index === 1) return <Medal className="h-5 w-5 text-gray-400" />;
    if (index === 2) return <Medal className="h-5 w-5 text-amber-600" />;
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Super Bowl Prop Bets
          </h1>
          <p className="text-muted-foreground">
            {hasAnswers ? 'Leaderboard & Results' : 'All Submissions'}
          </p>
        </div>

        {!isLocked && (
          <Alert className="mb-6 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800">
            <AlertDescription>
              <p className="font-semibold">Betting is still open!</p>
              <p className="text-sm mt-1">Bets can be viewed but not yet final. You can still submit or edit your predictions.</p>
              <Button onClick={() => navigate('/')} variant="outline" size="sm" className="mt-3">
                Submit/Edit Your Bets
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {!hasAnswers && isLocked && (
          <Alert className="mb-6 bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800">
            <AlertDescription>
              <p className="font-semibold">Bets are locked!</p>
              <p className="text-sm mt-1">All bets are now visible below. Official answers can be submitted at the admin panel.</p>
            </AlertDescription>
          </Alert>
        )}

        {hasAnswers && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-6 w-6 text-yellow-500" />
                Leaderboard
              </CardTitle>
              <CardDescription>
                {answeredQuestionsCount === PROP_BET_QUESTIONS.length - 1 
                  ? 'Final rankings based on all answers.'
                  : `Live standings based on ${answeredQuestionsCount} of ${PROP_BET_QUESTIONS.length - 1} answered question(s).`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Rank</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead className="text-right">Score</TableHead>
                      <TableHead className="text-right">Tiebreaker Diff</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scoredBets.map((bet, index) => (
                      <TableRow key={bet.pubkey}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {getRankIcon(index)}
                            {index + 1}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">{bet.name}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={index === 0 ? 'default' : 'secondary'}>
                            {bet.score}/{answeredQuestionsCount}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {bet.tiebreakerDiff === 999999 ? 'N/A' : bet.tiebreakerDiff.toFixed(1)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {!hasAnswers && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>All Bets</CardTitle>
              <CardDescription>
                {isLocked
                  ? 'Bets are locked and visible to everyone. Waiting for official answers to calculate scores...'
                  : 'Participants can still edit their bets until betting is closed'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(bets || []).length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-2">No bets found</p>
                  <p className="text-sm text-muted-foreground">Make sure participants have submitted their bets at the main page.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[200px]">Question</TableHead>
                        {(bets || []).map((bet) => (
                          <TableHead key={bet.pubkey} className="text-center min-w-[120px]">
                            {bet.name}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {PROP_BET_QUESTIONS.map((question) => (
                        <TableRow key={question.id}>
                          <TableCell className="font-medium">{question.question}</TableCell>
                          {(bets || []).map((bet) => {
                            const userAnswer = bet.answers[question.id];
                            return (
                              <TableCell key={bet.pubkey} className="text-center">
                                <Badge variant="outline">
                                  {userAnswer || 'N/A'}
                                </Badge>
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {hasAnswers && (
          <Card>
            <CardHeader>
              <CardTitle>Detailed Answers</CardTitle>
              <CardDescription>View everyone's answers compared to the official results</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[200px]">Question</TableHead>
                      <TableHead className="min-w-[120px]">Correct Answer</TableHead>
                      {scoredBets.map((bet) => (
                        <TableHead key={bet.pubkey} className="text-center min-w-[100px]">
                          {bet.name}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {PROP_BET_QUESTIONS.map((question) => (
                      <TableRow key={question.id}>
                        <TableCell className="font-medium">{question.question}</TableCell>
                        <TableCell>
                          {answers[question.id] ? (
                            <Badge variant="outline">{answers[question.id]}</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-muted-foreground">Pending</Badge>
                          )}
                        </TableCell>
                        {scoredBets.map((bet) => {
                          const userAnswer = bet.answers[question.id];
                          const officialAnswer = answers[question.id];
                          const hasOfficialAnswer = !!officialAnswer;
                          const isCorrect = userAnswer === officialAnswer;
                          
                          // Determine badge variant
                          let variant: 'default' | 'destructive' | 'outline' | 'secondary' = 'outline';
                          if (question.id === 'tiebreaker') {
                            variant = 'outline';
                          } else if (hasOfficialAnswer) {
                            // Only show correct/incorrect if official answer exists
                            variant = isCorrect ? 'default' : 'destructive';
                          } else {
                            // No official answer yet - show as secondary (neutral)
                            variant = 'secondary';
                          }
                          
                          return (
                            <TableCell key={bet.pubkey} className="text-center">
                              <Badge variant={variant}>
                                {userAnswer || 'N/A'}
                              </Badge>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mt-8 flex gap-3 justify-center">
          <Button onClick={() => navigate('/')} variant="outline">
            Back to Betting
          </Button>
          {gameConfig?.admin && (
            <Button onClick={() => navigate('/admin')} variant="outline">
              Admin Panel
            </Button>
          )}
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Vibed with <a href="https://shakespeare.diy" className="underline hover:text-foreground">Shakespeare</a></p>
        </div>
      </div>
    </div>
  );
}
