"use client";

import axios from "axios";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { buttonClasses } from "@/components/Site/buttonClasses";
import * as interfaces from "@/types/interfaces";
import { DetailPanel } from "./DetailPanel";
import { QueueEmpty, QueueError, QueueSkeleton } from "./QueueStates";
import { QueueTable } from "./QueueTable";
import { RejectDialog } from "./RejectDialog";

const fetchPendingLocations = async () => {
  const response = await axios.get(`${process.env.NEXT_PUBLIC_API}/pending-locations`);
  return response.data.payload as interfaces.PendingLocationsProps[];
};

function authHeaders() {
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("token="))
    ?.split("=")[1];
  return { headers: { Authorization: `Bearer ${token}` } };
}

export default function ValidationQueue() {
  const t = useTranslations("Queue");
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number>();
  const [rejecting, setRejecting] = useState<interfaces.PendingLocationsProps | null>(null);
  const [focusPanel, setFocusPanel] = useState(0);
  const panelHeadingRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const rejectTriggerRef = useRef<HTMLElement | null>(null);

  const { data: locations = [], isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["pendingLocations"],
    queryFn: fetchPendingLocations,
  });

  const approveMutation = useMutation({
    mutationFn: async (location: interfaces.PendingLocationsProps) => {
      return axios.post(
        `${process.env.NEXT_PUBLIC_API}/locations`,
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
        authHeaders(),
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
    onError: (error, location) => {
      console.error("Unable to perform request, please try again", error);
      toast.error(t("toast.approveFailed", { name: location.name }));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (location: interfaces.PendingLocationsProps) => {
      return axios.delete(
        `${process.env.NEXT_PUBLIC_API}/pending-locations/${location.id}`,
        authHeaders(),
      );
    },
    onSuccess: (_response, location) => {
      toast.success(t("toast.rejected", { name: location.name }));
      setRejecting(null);
      // The row and its reject button leave the page, so the focus goes to the title.
      titleRef.current?.focus();
      return queryClient.invalidateQueries({ queryKey: ["pendingLocations"] });
    },
    onError: (error, location) => {
      console.error("Unable to perform request, please try again", error);
      toast.error(t("toast.rejectFailed", { name: location.name }));
    },
  });

  useEffect(() => {
    if (focusPanel) panelHeadingRef.current?.focus();
  }, [focusPanel]);

  const busy = approveMutation.isPending || deleteMutation.isPending;
  const selected = locations.find((location) => location.id === selectedId) ?? locations[0];
  const refreshing = isFetching && !isLoading;

  let body = t("body", { count: locations.length });
  if (isLoading) body = t("bodyLoading");
  else if (isError) body = t("bodyError");
  else if (locations.length === 0) body = t("bodyEmpty");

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
          onClick={() => refetch()}
          disabled={isFetching}
          className={buttonClasses("secondary", "md", "shrink-0 self-start px-4 disabled:cursor-wait sm:self-auto")}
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

      {isLoading ? (
        <QueueSkeleton />
      ) : isError ? (
        <QueueError onRetry={() => refetch()} />
      ) : locations.length === 0 || !selected ? (
        <QueueEmpty onRefresh={() => refetch()} refreshing={refreshing} />
      ) : (
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <p className="text-right font-sans text-[13px] font-semibold text-fg-secondary">
              {t("count", { count: locations.length })}
            </p>
            <QueueTable
              locations={locations}
              selectedId={selected.id}
              busy={busy}
              onView={(id) => {
                setSelectedId(id);
                setFocusPanel((tick) => tick + 1);
              }}
              onApprove={(location) => approveMutation.mutate(location)}
              onReject={openReject}
            />
          </div>
          <DetailPanel
            ref={panelHeadingRef}
            location={selected}
            busy={busy}
            approving={approveMutation.isPending && approveMutation.variables?.id === selected.id}
            onApprove={() => approveMutation.mutate(selected)}
            onReject={() => openReject(selected)}
          />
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
