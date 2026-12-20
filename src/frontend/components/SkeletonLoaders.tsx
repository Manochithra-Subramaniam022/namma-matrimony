'use client';

import React from 'react';

function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-gradient-to-r from-[#EFE6DA] via-[#F7F1E8] to-[#EFE6DA] rounded-lg ${className}`}
      aria-hidden="true"
    />
  );
}

export function MatchCardsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="row g-3 g-md-4" aria-label="Loading profiles">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="col-12 col-md-6 col-lg-4">
          <div className="h-full bg-white rounded-2xl sm:rounded-3xl border-2 border-primary/10 overflow-hidden shadow-xs p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <SkeletonBlock className="h-5 w-24 rounded-full" />
              <SkeletonBlock className="h-5 w-20 rounded-md" />
            </div>
            <div className="flex items-center gap-3.5">
              <SkeletonBlock className="w-20 h-24 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-5 w-3/4" />
                <SkeletonBlock className="h-3.5 w-1/2" />
                <SkeletonBlock className="h-3.5 w-2/3" />
                <SkeletonBlock className="h-3.5 w-1/3" />
              </div>
            </div>
            <div className="pt-2 border-t border-primary/10 flex items-center justify-between gap-2">
              <SkeletonBlock className="h-8 w-32 rounded-full" />
              <div className="flex items-center gap-1.5">
                <SkeletonBlock className="h-8 w-8 rounded-full" />
                <SkeletonBlock className="h-8 w-8 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function LandingPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] pb-16">
      {/* Header Skeleton */}
      <div className="bg-white/95 border-b border-primary/10 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="w-10 h-10 rounded-xl" />
          <div className="space-y-1.5">
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="h-2.5 w-24" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-8 w-20 rounded-full" />
          <SkeletonBlock className="h-8 w-24 rounded-full" />
        </div>
      </div>

      {/* Hero Skeleton */}
      <div className="container-fluid px-3 px-sm-4 px-lg-5 pt-6 sm:pt-10 max-w-6xl mx-auto space-y-6">
        <div className="text-center space-y-3 py-4">
          <SkeletonBlock className="h-6 w-56 rounded-full mx-auto" />
          <SkeletonBlock className="h-9 sm:h-11 w-4/5 max-w-2xl mx-auto" />
          <SkeletonBlock className="h-4 w-2/3 max-w-lg mx-auto" />
          <SkeletonBlock className="h-11 w-48 rounded-full mx-auto mt-2" />
        </div>

        <MatchCardsGridSkeleton count={6} />
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] pb-16">
      {/* Header Skeleton */}
      <div className="bg-white/95 border-b border-primary/10 h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="w-8 h-8 rounded-full" />
          <SkeletonBlock className="w-28 h-8 rounded-xl" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="w-16 h-7 rounded-full" />
          <SkeletonBlock className="w-20 h-7 rounded-full" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-6">
        {/* Hero Banner Skeleton */}
        <div className="rounded-2xl sm:rounded-3xl p-5 sm:p-8 bg-primary/10 border-2 border-[#D4AF37]/30">
          <div className="row align-items-center g-3">
            <div className="col-12 col-lg-8 flex items-center gap-3.5">
              <SkeletonBlock className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-6 w-52 sm:w-72" />
                <SkeletonBlock className="h-4 w-36" />
              </div>
            </div>
            <div className="col-12 col-lg-4 d-flex justify-content-lg-end">
              <SkeletonBlock className="h-10 w-full sm:w-48 rounded-full" />
            </div>
          </div>
        </div>

        {/* Notification Card Skeleton */}
        <div className="bg-amber-50/60 border-2 border-amber-200 rounded-2xl p-4 sm:p-5">
          <div className="row align-items-center g-3">
            <div className="col-12 col-md-8 flex items-center gap-3">
              <SkeletonBlock className="w-11 h-11 rounded-2xl shrink-0" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-3 w-full" />
              </div>
            </div>
            <div className="col-12 col-md-4 d-flex justify-content-md-end">
              <SkeletonBlock className="h-9 w-full sm:w-32 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Filter Bar Skeleton */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-primary/15">
          <div className="row align-items-center g-3">
            <div className="col-12 col-lg-7 space-y-2">
              <SkeletonBlock className="h-6 w-56" />
              <SkeletonBlock className="h-3.5 w-3/4" />
            </div>
            <div className="col-12 col-lg-5 d-flex justify-content-lg-end">
              <SkeletonBlock className="h-9 w-full sm:w-64 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Candidate Cards Grid Skeleton */}
        <div className="row g-3 g-md-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="col-12 col-md-6">
              <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-primary/15 p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SkeletonBlock className="h-5 w-24 rounded-full" />
                    <SkeletonBlock className="h-5 w-20 rounded-full" />
                  </div>
                  <SkeletonBlock className="h-5 w-24 rounded-md" />
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                  <SkeletonBlock className="w-24 h-28 sm:w-28 sm:h-32 rounded-2xl mx-auto sm:mx-0 shrink-0" />
                  <div className="flex-1 space-y-2.5">
                    <SkeletonBlock className="h-5 w-2/3" />
                    <SkeletonBlock className="h-3.5 w-1/2" />
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <SkeletonBlock className="h-3.5 w-full" />
                      <SkeletonBlock className="h-3.5 w-full" />
                      <SkeletonBlock className="h-3.5 w-full" />
                      <SkeletonBlock className="h-3.5 w-full" />
                    </div>
                  </div>
                </div>
                <div className="pt-3 border-t border-primary/10 flex items-center justify-between">
                  <SkeletonBlock className="h-8 w-36 rounded-full" />
                  <div className="flex items-center gap-2">
                    <SkeletonBlock className="h-8 w-8 rounded-full" />
                    <SkeletonBlock className="h-8 w-8 rounded-full" />
                    <SkeletonBlock className="h-8 w-8 rounded-full" />
                    <SkeletonBlock className="h-8 w-8 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RegisterPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] pb-16">
      {/* Header Skeleton */}
      <div className="bg-white/95 border-b border-primary/10 h-16 px-4 sm:px-6 flex items-center justify-between max-w-4xl mx-auto">
        <SkeletonBlock className="w-32 h-9 rounded-xl" />
        <SkeletonBlock className="w-24 h-8 rounded-full" />
      </div>

      <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-6 space-y-6">
        {/* Stepper Skeleton */}
        <div className="bg-white rounded-2xl border border-primary/15 p-4 flex items-center justify-between gap-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex-1 flex items-center gap-2">
              <SkeletonBlock className="w-8 h-8 rounded-full shrink-0" />
              <SkeletonBlock className="h-3.5 w-full hidden sm:block" />
            </div>
          ))}
        </div>

        {/* Form Card Skeleton */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-primary/15 p-5 sm:p-8 space-y-5 shadow-xs">
          <div className="space-y-2 border-b border-primary/10 pb-4">
            <SkeletonBlock className="h-6 w-56" />
            <SkeletonBlock className="h-3.5 w-80 max-w-full" />
          </div>

          <div className="row g-3">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="col-12 col-sm-6 space-y-2">
                <SkeletonBlock className="h-3.5 w-28" />
                <SkeletonBlock className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-primary/10 flex items-center justify-between gap-3">
            <SkeletonBlock className="h-10 w-28 rounded-full" />
            <SkeletonBlock className="h-10 w-36 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminProfilesListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bg-white rounded-2xl border border-primary/15 p-4 sm:p-5 shadow-xs">
          <div className="row align-items-center g-3">
            <div className="col-12 col-md-7 flex items-center gap-3.5">
              <SkeletonBlock className="w-16 h-16 rounded-2xl shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <SkeletonBlock className="h-5 w-24 rounded-full" />
                  <SkeletonBlock className="h-5 w-20 rounded-md" />
                </div>
                <SkeletonBlock className="h-5 w-48" />
                <SkeletonBlock className="h-3.5 w-64 max-w-full" />
              </div>
            </div>
            <div className="col-12 col-md-5 d-flex justify-content-md-end gap-2">
              <SkeletonBlock className="h-9 w-24 rounded-full" />
              <SkeletonBlock className="h-9 w-24 rounded-full" />
              <SkeletonBlock className="h-9 w-9 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminConsoleSkeleton() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] pb-16">
      <div className="bg-white border-b border-primary/10 h-16 px-4 sm:px-6 flex items-center justify-between max-w-7xl mx-auto">
        <SkeletonBlock className="w-40 h-9 rounded-xl" />
        <div className="flex items-center gap-2">
          <SkeletonBlock className="w-24 h-8 rounded-full" />
          <SkeletonBlock className="w-20 h-8 rounded-full" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 space-y-6">
        <div className="row g-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="col-6 col-md-3">
              <div className="bg-white rounded-2xl border border-primary/15 p-4 space-y-2">
                <SkeletonBlock className="h-3.5 w-24" />
                <SkeletonBlock className="h-8 w-16" />
              </div>
            </div>
          ))}
        </div>

        <AdminProfilesListSkeleton count={4} />
      </div>
    </div>
  );
}
