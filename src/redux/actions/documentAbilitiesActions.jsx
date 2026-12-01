import api from "../api";
import { parseApiError } from "../../utils/apiHelpers";

// GET /me/documents-abilities (backend API doc §20.18). A failure leaves the
// abilities null, so ability-gated menu items stay hidden; the screens
// themselves still answer with the server's own refusal.
export const loadDocumentAbilities = () => async (dispatch) => {
  dispatch({ type: "DOCUMENT_ABILITIES_START" });
  try {
    const response = await api.get("/me/documents-abilities");
    dispatch({ type: "DOCUMENT_ABILITIES_SUCCESS", payload: response.data.data });
  } catch (error) {
    dispatch({ type: "DOCUMENT_ABILITIES_FAILURE", payload: parseApiError(error).message });
  }
};
