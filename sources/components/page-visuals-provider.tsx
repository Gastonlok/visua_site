'use client';
import {createContext,useContext} from 'react';
import type {PageVisual,VisualMap} from '@/lib/page-visuals';
const VisualContext=createContext<VisualMap>({});
export function PageVisualsProvider({values,children}:{values:VisualMap;children:React.ReactNode}){return <VisualContext.Provider value={values}>{children}</VisualContext.Provider>}
export function usePageVisual(slot:string,fallback:PageVisual){return useContext(VisualContext)[slot]?.value||fallback}
export function usePageVisualOverride(slot:string){return useContext(VisualContext)[slot]?.value||null}
