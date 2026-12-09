import { useEffect, useState } from "react";
import { client } from "../../api";
import { HelloScreen } from "./HelloScreen";

export function HelloScreenContainer() {
  const [message, setMessage] = useState("...");

  useEffect(() => {
    let ignore = false;
    client.api.hello.$get().then(async (res) => {
      if (res.status !== 200) return;
      const body = await res.json();
      if (!ignore) setMessage(body.message);
    });
    return () => {
      ignore = true;
    };
  }, []);

  return <HelloScreen message={message} />;
}
