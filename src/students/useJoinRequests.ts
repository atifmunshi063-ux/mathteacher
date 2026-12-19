import { useState, useEffect } from 'react';
import { JoinRequest, subscribeToJoinRequests, getJoinRequests, syncJoinRequestsWithBackend } from './joinRequestService';

export function useJoinRequests() {
  const [requests, setRequests] = useState<JoinRequest[]>(() => getJoinRequests());

  useEffect(() => {
    // Initial sync with backend
    syncJoinRequestsWithBackend().then(() => {
      setRequests(getJoinRequests());
    });

    const unsubscribe = subscribeToJoinRequests(() => {
      setRequests(getJoinRequests());
    });

    // Poll backend every 10 seconds for real-time join request detection
    const interval = setInterval(() => {
      syncJoinRequestsWithBackend().then(() => {
        setRequests(getJoinRequests());
      });
    }, 10000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const pendingRequests = requests.filter(r => r.status === 'pending');

  return { requests, pendingRequests };
}
