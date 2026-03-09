import {
  REGISTER_REQUEST,
  REGISTER_SUCCESS,
  REGISTER_FAILED
} from "../actions/auth";

const initialState = {
  loading: false,
  user: null,
  error: null
};

export default function authReducer(state = initialState, action) {

  switch (action.type) {

    case REGISTER_REQUEST:
      return {
        ...state,
        loading: true,
        error: null
      };

    case REGISTER_SUCCESS:
      return {
        ...state,
        loading: false,
        user: action.payload
      };

    case REGISTER_FAILED:
      return {
        ...state,
        loading: false,
        error: action.payload
      };

    default:
      return state;
  }

}