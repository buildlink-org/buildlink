
import React, { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { connectionsService } from "@/services/connectionsService";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";

interface ConnectButtonProps {
  targetUserId: string;
  size?: "default" | "sm";
  className?: string;
}

const ConnectButton: React.FC<ConnectButtonProps> = ({ targetUserId, size = "default", className }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<"not_connected" | "pending_incoming" | "pending_outgoing" | "accepted" | "loading">("loading");
  const [reqId, setReqId] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    if (!user) return;
    setStatus("loading");
    const { data, error } = await connectionsService.getConnectionStatus(user.id, targetUserId);
    if (error) {
      toast({ title: "Failed to load connection", description: error.message, variant: "destructive" });
      setStatus("not_connected");
      return;
    }
    if (!data) {
      setStatus("not_connected");
    } else if (data.status === "pending") {
      setReqId(data.id);
      setStatus(data.user_id === user.id ? "pending_outgoing" : "pending_incoming");
    } else if (data.status === "accepted") {
      setStatus("accepted");
    }
  }, [user, targetUserId, toast]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleConnect = async () => {
    if (!user) return;
    setStatus("loading");
    const { data, error } = await connectionsService.connect(user.id, targetUserId);
    if (error) {
      toast({ title: "Failed to send connection", description: error.message, variant: "destructive" });
      setStatus("not_connected");
    } else {
      setReqId(data.id);
      setStatus(data.user_id === user.id ? "pending_outgoing" : "pending_incoming");
      toast({ title: "Request sent", description: "Connection request sent!" });
    }
  };

  const handleAccept = async () => {
    if (!reqId) return;
    setStatus("loading");
    const { error } = await connectionsService.acceptRequest(reqId);
    if (error) {
      toast({ title: "Failed to accept connection", description: error.message, variant: "destructive" });
    } else {
      setStatus("accepted");
      toast({ title: "Connected", description: "You're now connected!" });
    }
  };

  if (user?.id === targetUserId) return null;

  if (status === "loading") return <Button size={size} className={className} disabled>Loading...</Button>;
  if (status === "not_connected") return <Button size={size} className={className} onClick={handleConnect}>Connect</Button>;
  if (status === "pending_outgoing") return <Button size={size} className={className} variant="outline" disabled>Request Sent</Button>;
  if (status === "pending_incoming") return (
    <Button size={size} className={className} onClick={handleAccept} variant="outline">
      Accept Connection
    </Button>
  );
  if (status === "accepted") return <Button size={size} className={className} disabled>Connected</Button>;
  return null;
};

export default ConnectButton;
