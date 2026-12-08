import { useEffect, useState } from "react";
import { client } from "./api";

export function App() {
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

  return <h1>{message}</h1>;
}
