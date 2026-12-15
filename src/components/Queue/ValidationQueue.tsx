"use client";

import axios, { type AxiosError } from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { buttonClasses } from "@/components/Site/buttonClasses";
import * as interfaces from "@/types/interfaces";
import { DetailPanel } from "./DetailPanel";
import { QueueEmpty, QueueError, QueueNoMatch, QueueSessionEnded, QueueSkeleton } from "./QueueStates";

import { QueuePagination } from "./QueuePagination";
import { QueueTable } from "./QueueTable";
import { QueueToolbar, type Density } from "./QueueToolbar";
import { PAGE_SIZE, filterLocations, pageCount, type TypeFilter } from "./queueFilter";
import { RejectDialog } from "./RejectDialog";

const DENSITY_KEY = "cc-admin:queue-density";

// The route answers 504 after 20 s. A longer limit here lets that answer
// arrive first, and stops a request that never ends, which kept "Atualizar
// fila" busy until a reload.
const QUEUE_TIMEOUT_MS = 25_000;

const fetchPendingLocations = async ({ signal }: { signal?: AbortSignal }) => {
  // The route adds the token from the httpOnly cookie (src/app/api/admin).
  const response = await axios.get("/api/admin/pending-locations", { signal, timeout: QUEUE_TIMEOUT_MS });
  return response.data.payload as interfaces.PendingLocationsProps[];
};

// The admin token lasts 15 min and the admin has no refresh. A retry or a
// "Tentar de novo" cannot fix a 401, only a new sign-in can.
function isSessionError(error: unknown) {
  const status = (error as AxiosError | null)?.response?.status;
  return status === 401 || status === 403;
}

export default function ValidationQueue() {
  const t = useTranslations("Queue");
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number>();
  const [rejecting, setRejecting] = useState<interfaces.PendingLocationsProps | null>(null);
  const [focusPanel, setFocusPanel] = useState(0);
  const [mutationSessionEnded, setMutationSessionEnded] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [page, setPage] = useState(1);
  const [density, setDensity] = useState<Density>("comfortable");
  const panelHeadingRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const rejectTriggerRef = useRef<HTMLElement | null>(null);

  const { data: locations = [], isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["pendingLocations"],
    queryFn: fetchPendingLocations,
    // A 504 means that /api/admin already waited 20 s for the API. 3 more
    // tries made the queue wait 90 s before the error.
    retry: (failureCount, failure) =>
      !isSessionError(failure) && (failure as AxiosError | null)?.response?.status !== 504 && failureCount < 3,
  });
  const sessionEnded = mutationSessionEnded || (isError && isSessionError(error));

  // The alert replaces the panel and the row, so the button that had the
  // focus leaves the page. The focus goes to the title, as after a success.
  function endSession() {
    setMutationSessionEnded(true);
    titleRef.current?.focus();
  }

  const approveMutation = useMutation({
    mutationFn: async (location: interfaces.PendingLocationsProps) => {
      return axios.post(
        "/api/admin/locations",
        {
          id: location.id,
          name: location.name,
          type: location.type,
          address: location.address,
          contact: location.contact,
          coords: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          },
          image_url: location.image_url,
        },
      );
    },
    onSuccess: (_response, location) => {
      toast.success(t("toast.approved", { name: location.name }));
      // The approved row leaves the page, so the focus goes to the title.
      titleRef.current?.focus();
      // Returning the promise keeps the mutation pending until the queue
      // reloads, so a second click cannot approve the same location again.
      return queryClient.invalidateQueries({ queryKey: ["pendingLocations"] });
    },
    onError: (failure, location) => {
      if (isSessionError(failure)) endSession();
      else toast.error(t("toast.approveFailed", { name: location.name }));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (location: interfaces.PendingLocationsProps) => {
      return axios.delete(`/api/admin/pending-locations/${location.id}`);
    },
    onSuccess: (_response, location) => {
      toast.success(t("toast.rejected", { name: location.name }));
      setRejecting(null);
      // The row and its reject button leave the page, so the focus goes to the title.
      titleRef.current?.focus();
      return queryClient.invalidateQueries({ queryKey: ["pendingLocations"] });
    },
    onError: (failure, location) => {
      if (isSessionError(failure)) {
        setRejecting(null);
        endSession();
      } else toast.error(t("toast.rejectFailed", { name: location.name }));
    },
  });

  useEffect(() => {
    if (focusPanel) panelHeadingRef.current?.focus();
  }, [focusPanel]);

  // The server render has no localStorage, so the saved density comes after
  // the first render. Storage can throw in a private window: the default stays.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(DENSITY_KEY) === "compact") setDensity("compact");
    } catch {}
  }, []);

  function changeDensity(value: Density) {
    setDensity(value);
    try {
      window.localStorage.setItem(DENSITY_KEY, value);
    } catch {}
  }

  const busy = approveMutation.isPending || deleteMutation.isPending;
  const filtered = filterLocations(locations, search, typeFilter);
  // An approval or a rejection can empty the last page, so the page shrinks with the list.
  const currentPage = Math.min(page, pageCount(filtered.length));
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selected = visible.find((location) => location.id === selectedId) ?? visible[0];
  const refreshing = isFetching && !isLoading;

  let body = t("body", { count: locations.length });
  if (sessionEnded) body = t("bodySession");
  else if (isLoading) body = t("bodyLoading");
  else if (isError) body = t("bodyError");
  else if (locations.length === 0) body = t("bodyEmpty");

  // cancelRefetch false joins the request in flight. A guard on isFetching
  // reads the last render and let a double click send 2 requests.
  function refresh() {
    if (sessionEnded) return;
    refetch({ cancelRefetch: false });
  }

  function openReject(location: interfaces.PendingLocationsProps) {
    rejectTriggerRef.current = document.activeElement as HTMLElement | null;
    setRejecting(location);
  }

  function closeDialog() {
    setRejecting(null);
    rejectTriggerRef.current?.focus();
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div className="flex flex-col gap-1.5">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="font-sans text-title font-bold text-fg focus:outline-none"
          >
            {t("title")}
          </h1>
          <p aria-live="polite" className="font-sans text-body text-fg-secondary">
            {body}
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          aria-disabled={isFetching || sessionEnded}
          className={buttonClasses(
            "secondary",
            "md",
            `shrink-0 self-start px-4 sm:self-auto ${sessionEnded ? "aria-disabled:cursor-not-allowed aria-disabled:opacity-60" : "aria-disabled:cursor-wait"}`,
          )}
        >
          {refreshing ? (
            <>
              <Loader2 aria-hidden="true" size={16} className="animate-spin text-fg-secondary" />
              {t("refreshing")}
            </>
          ) : (
            t("refresh")
          )}
        </button>
      </div>

      {sessionEnded ? (
        <QueueSessionEnded />
      ) : isLoading ? (
        <QueueSkeleton />
      ) : isError ? (
        <QueueError onRetry={refresh} />
      ) : locations.length === 0 ? (
        <QueueEmpty onRefresh={refresh} refreshing={refreshing} />
      ) : (
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <QueueToolbar
              search={search}
              type={typeFilter}
              density={density}
              count={locations.length}
              onSearch={(value) => {
                setSearch(value);
                setPage(1);
              }}
              onType={(value) => {
                setTypeFilter(value);
                setPage(1);
              }}
              onDensity={changeDensity}
            />
            {!selected ? (
              <QueueNoMatch
                onClear={() => {
                  setSearch("");
                  setTypeFilter("all");
                  setPage(1);
                }}
              />
            ) : (
              <QueueTable
                locations={visible}
                compact={density === "compact"}
                footer={<QueuePagination page={currentPage} total={filtered.length} onPage={setPage} />}
                selectedId={selected.id}
                busy={busy}
                onView={(id) => {
                  setSelectedId(id);
                  setFocusPanel((tick) => tick + 1);
                }}
                onApprove={(location) => approveMutation.mutate(location)}
                onReject={openReject}
              />
            )}
          </div>
          {selected && (
            <DetailPanel
              ref={panelHeadingRef}
              location={selected}
              busy={busy}
              approving={approveMutation.isPending && approveMutation.variables?.id === selected.id}
              onApprove={() => approveMutation.mutate(selected)}
              onReject={() => openReject(selected)}
            />
          )}
        </div>
      )}

      {rejecting && (
        <RejectDialog
          name={rejecting.name}
          pending={deleteMutation.isPending}
          onCancel={closeDialog}
          onConfirm={() => deleteMutation.mutate(rejecting)}
        />
      )}

      <ToastContainer />
    </>
  );
}
