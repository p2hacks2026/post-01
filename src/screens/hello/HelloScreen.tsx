import { useEffect, useState } from "react";
import { client } from "../../api";
import { HelloView } from "./HelloView";

export function HelloScreen() {
  const [message, setMessage] = useState("...");

  useEffect(() => {
    let ignore = false;
    client.api.hello
      .$get()
      .then((res) => res.json())
      .then((body) => {
        if (!ignore) setMessage(body.message);
      });
    return () => {
      ignore = true;
    };
  }, []);

  return <HelloView message={message} />;
}
