import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { set } from "lodash";

interface DomainUser {
  currentIndex: number;
  api: any;
  changes: {
    domain: any;
  };
}

type AvailableResources = "domain";

const initialState: DomainUser = {
  currentIndex: localStorage.getItem("X-CURRENT-INDEX")
    ? parseInt(localStorage.getItem("X-CURRENT-INDEX") as string)
    : 0,
  api: {},
  changes: {
    domain: undefined,
  },
};

export const DomainUserSlice = createSlice({
  name: "DomainUser",
  initialState,
  reducers: {
    changeCurrentIndex: (state, payload: PayloadAction<number>) => {
      state.currentIndex = payload.payload;
    },
    updateDomainsUser: (state, action) => {
      state.api = action.payload;
    },
    injectInChanges: (
      state,
      action: PayloadAction<{ object: AvailableResources; data: any }>,
    ) => {
      state.changes[action.payload.object] = action.payload.data;
    },
    updateChanges: (
      state,
      action: PayloadAction<{
        object: AvailableResources;
        property: string;
        value: any;
      }>,
    ) => {
      state.changes[action.payload.object] = set(
        state.changes[action.payload.object],
        action.payload.property,
        action.payload.value,
      );
    },
    resetChanges: (state, action: PayloadAction<AvailableResources>) => {
      state.changes[action.payload] =
        state.api[state.currentIndex][action.payload];
    },
    updateRecord: (
      state,
      action: PayloadAction<{
        object: AvailableResources;
        data: any;
      }>,
    ) => {
      state.api[state.currentIndex][action.payload.object] =
        action.payload.data;
    },
  },
});

export const {
  changeCurrentIndex,
  updateDomainsUser,
  injectInChanges,
  resetChanges,
  updateChanges,
  updateRecord,
} = DomainUserSlice.actions;
