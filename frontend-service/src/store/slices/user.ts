import { set } from "lodash";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Authenticated, Registered } from "@/common/interfaces/auth";

interface UserState {
  authenticated: boolean;
  user: any;
  changes: any;
}

const initialState: UserState = {
  authenticated: false,
  user: {},
  changes: {},
};

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    updateUser: (state, action) => {
      state.user = action.payload;
    },
    injectInChanges: (state) => {
      state.changes = state.user;
    },
    injectInChangesWithData: (state, action) => {
      state.changes = action.payload;
    },
    resetChanges: (state) => {
      state.changes = state.user;
    },
    authenticate: (state, action: PayloadAction<Authenticated>) => {
      state.authenticated = action.payload.authenticated;
      state.user = action.payload.user;
    },
    register: (state, action: PayloadAction<Registered>) => {
      state.authenticated = true;
      state.user = action.payload.user;
    },
    updateChanges: (
      state,
      action: PayloadAction<{ property: string; value: any }>,
    ) => {
      set(state.changes, action.payload.property, action.payload.value);
    },
    deletePassword: (state) => {
      delete state.changes["password"];
      delete state.user["password"];
    },
  },
});

export const {
  updateUser,
  injectInChanges,
  injectInChangesWithData,
  resetChanges,
  authenticate,
  register,
  updateChanges,
  deletePassword,
} = userSlice.actions;
