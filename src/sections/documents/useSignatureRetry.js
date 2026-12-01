import { useCallback, useRef, useState } from "react";
import { parseApiError } from "../../utils/apiHelpers";
import { sendWithSignature } from "./signing";

// The 428 flow with its pad (§20.9, §20.17): `run(request)` sends the plain
// axios call; on 428 the pad opens, and once a signature is saved the same
// request goes once more. Spread `padProps` onto <SignaturePadModal />.
//
// `run` resolves `{ done: true, response }` or `{ cancelled: true }`, and
// rejects with the parsed API error. `run(request, { password })` hands the
// mark's password to the pad, which stores the signature with it (§20.1).
const useSignatureRetry = () => {
  const [show, setShow] = useState(false);
  const [password, setPassword] = useState("");
  const settle = useRef(null);

  const finish = useCallback((drawn) => {
    setShow(false);
    settle.current?.(drawn);
    settle.current = null;
  }, []);

  const drawSignature = useCallback(
    () =>
      new Promise((resolve) => {
        settle.current = resolve;
        setShow(true);
      }),
    []
  );

  const run = useCallback(
    (request, confirmation = {}) => {
      setPassword(confirmation.password ?? "");
      return sendWithSignature(
        () =>
          request().catch((error) => {
            throw parseApiError(error);
          }),
        drawSignature
      );
    },
    [drawSignature]
  );

  return {
    run,
    padProps: {
      show,
      password,
      onSaved: () => finish(true),
      onHide: () => finish(false),
    },
  };
};

export default useSignatureRetry;
