import type { Libraries } from "@react-google-maps/api"

// Definido FUERA de cualquier componente para evitar re-renders.
// @react-google-maps/api advierte si la referencia de libraries cambia entre renders.
export const MAPS_LIBRARIES: Libraries = ["places"]

export const MAPS_LOADER_ID = "goparty-maps-script"
