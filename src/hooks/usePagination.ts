"use client";
import { useState } from "react";

/**
 * Pages through `items`, `pageSize` at a time, back on page 1 whenever the
 * list itself changes (a new filter or search). That reset happens during
 * render, not in an effect, per
 * https://react.dev/learn/you-might-not-need-an-effect.
 */
export function usePagination<T>(items: T[], pageSize: number) {
  const [page, setPage] = useState(1);
  const [prevItems, setPrevItems] = useState(items);
  if (items !== prevItems) {
    setPrevItems(items);
    setPage(1);
  }
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  return {
    pageItems,
    currentPage,
    totalPages,
    previous: () => setPage((p) => Math.max(1, p - 1)),
    next: () => setPage((p) => Math.min(totalPages, p + 1)),
  };
}
