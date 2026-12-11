import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { apiRequest } from '../api/client';
import { FocusSession, StatsSummary, Subject } from '../types';
import { useAuth } from './AuthContext';

interface DataContextValue {
  subjects: Subject[];
  sessions: FocusSession[];
  summary: StatsSummary | null;
  loading: boolean;
  refreshing: boolean;
  error: string;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: React.PropsWithChildren) {
  const { user, apiUrl } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [summary, setSummary] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const requestNumber = useRef(0);

  const refreshData = useCallback(async () => {
    if (!user) {
      setSubjects([]);
      setSessions([]);
      setSummary(null);
      setError('');
      return;
    }
    const currentRequest = ++requestNumber.current;
    setRefreshing(true);
    setError('');
    try {
      const [subjectResult, sessionResult, summaryResult] = await Promise.all([
        apiRequest<{ subjects: Subject[] }>('/subjects'),
        apiRequest<{ sessions: FocusSession[] }>('/sessions?limit=200'),
        apiRequest<{ summary: StatsSummary }>('/stats/summary'),
      ]);
      if (currentRequest !== requestNumber.current) return;
      setSubjects(subjectResult.subjects);
      setSessions(sessionResult.sessions);
      setSummary(summaryResult.summary);
    } catch (refreshError) {
      if (currentRequest === requestNumber.current) {
        setError(refreshError instanceof Error ? refreshError.message : 'Unable to load your garden data.');
      }
    } finally {
      if (currentRequest === requestNumber.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setLoading(true);
      void refreshData();
    } else {
      requestNumber.current += 1;
      setSubjects([]);
      setSessions([]);
      setSummary(null);
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, apiUrl, refreshData]);

  const value = useMemo(
    () => ({ subjects, sessions, summary, loading, refreshing, error, refreshData }),
    [subjects, sessions, summary, loading, refreshing, error, refreshData],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useFocusData() {
  const value = useContext(DataContext);
  if (!value) throw new Error('useFocusData must be used inside DataProvider.');
  return value;
}
