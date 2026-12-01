// What the documents screens may offer the signed-in account
// (GET /me/documents-abilities, backend API doc §20.18): read once per
// sign-in, dropped on sign-out so the next account never sees the last one's.
const initialState = {
  data: null,
  loading: false,
  error: null,
};

const documentAbilitiesReducer = (state = initialState, action) => {
  switch (action.type) {
    case "DOCUMENT_ABILITIES_START":
      return { ...state, loading: true, error: null };
    case "DOCUMENT_ABILITIES_SUCCESS":
      return { data: action.payload, loading: false, error: null };
    case "DOCUMENT_ABILITIES_FAILURE":
      return { ...state, loading: false, error: action.payload };
    case "LOGOUT_SUCCESS":
      return initialState;
    default:
      return state;
  }
};

export default documentAbilitiesReducer;
