'use client';

import { createContext, useContext } from 'react';
import type { VisitorRegion } from '@/utils/visitorRegion';
import { DEFAULT_REGION } from '@/utils/regions';

const RegionContext = createContext<VisitorRegion>({ code: DEFAULT_REGION, source: 'default' });

export function RegionProvider({ value, children }: { value: VisitorRegion; children: React.ReactNode }) {
	return <RegionContext.Provider value={value}>{children}</RegionContext.Provider>;
}

/** The visitor's governorate as resolved on the server for this request. */
export function useRegion() {
	return useContext(RegionContext);
}
