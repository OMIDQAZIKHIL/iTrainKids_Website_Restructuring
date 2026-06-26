import React, { createContext, useContext } from 'react';

const PortalApiContext = createContext(null);

export const PortalApiProvider = ({ api, role = 'super_admin', children }) => (
  <PortalApiContext.Provider value={{ api, role }}>{children}</PortalApiContext.Provider>
);

export const usePortalApi  = () => useContext(PortalApiContext)?.api;
export const usePortalRole = () => useContext(PortalApiContext)?.role ?? 'super_admin';
