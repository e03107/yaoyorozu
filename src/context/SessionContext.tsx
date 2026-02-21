import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { CharacterCard, RoundResult, SessionState } from '../types';

interface SessionContextType {
    session: SessionState;
    sessionId: string | null;
    setPlaceName: (name: string) => void;
    setLocalInfo: (info: string) => void;
    setSessionId: (id: string) => void;
    setCharacter: (char: CharacterCard) => void;
    setLocalTraits: (traits: string) => void;
    setRoundResult: (round: number, result: RoundResult) => void;
    resetSession: () => void;
}

const defaultSession: SessionState = {
    sessionId: null,
    placeName: '',
    localInfo: '',
    character: null,
    localTraits: null,
    roundResults: [null, null, null],
};

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<SessionState>(defaultSession);

    const setPlaceName = useCallback((name: string) =>
        setSession((s) => ({ ...s, placeName: name })), []);

    const setLocalInfo = useCallback((info: string) =>
        setSession((s) => ({ ...s, localInfo: info })), []);

    const setSessionId = useCallback((id: string) =>
        setSession((s) => ({ ...s, sessionId: id })), []);

    const setCharacter = useCallback((char: CharacterCard) =>
        setSession((s) => ({ ...s, character: char })), []);

    const setLocalTraits = useCallback((traits: string) =>
        setSession((s) => ({ ...s, localTraits: traits })), []);

    const setRoundResult = useCallback((round: number, result: RoundResult) =>
        setSession((s) => {
            const next = [...s.roundResults] as (RoundResult | null)[];
            next[round - 1] = result;
            return { ...s, roundResults: next };
        }), []);

    const resetSession = useCallback(() => setSession(defaultSession), []);

    return (
        <SessionContext.Provider
            value={{
                session,
                sessionId: session.sessionId,
                setPlaceName,
                setLocalInfo,
                setSessionId,
                setCharacter,
                setLocalTraits,
                setRoundResult,
                resetSession,
            }}
        >
            {children}
        </SessionContext.Provider>
    );
}

export function useSession(): SessionContextType {
    const ctx = useContext(SessionContext);
    if (!ctx) throw new Error('useSession must be used within SessionProvider');
    return ctx;
}
