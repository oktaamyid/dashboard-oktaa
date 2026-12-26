import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebaseConfig";
import type { PathRoute } from "@/app/types";

const COLLECTION_NAME = "path_routes";

export async function getPathRoutes(): Promise<PathRoute[]> {
  const snapshot = await getDocs(collection(db, COLLECTION_NAME));
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<PathRoute, "id">),
  }));
}

export async function getActivePathRoutes(): Promise<PathRoute[]> {
  const q = query(
    collection(db, COLLECTION_NAME),
    where("isActive", "==", true)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<PathRoute, "id">),
  }));
}

export async function createPathRoute(
  data: Omit<PathRoute, "id">
): Promise<string> {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...data,
    slug: data.slug.trim().toLowerCase().replace(/^\/+|\/+$/g, ""),
    targetUrl: data.targetUrl.trim().replace(/\/+$/, ""),
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function updatePathRoute(
  id: string,
  data: Partial<Omit<PathRoute, "id">>
): Promise<void> {
  const normalized: Partial<Omit<PathRoute, "id">> = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  if (typeof data.slug === "string") {
    normalized.slug = data.slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  }
  if (typeof data.targetUrl === "string") {
    normalized.targetUrl = data.targetUrl.trim().replace(/\/+$/, "");
  }
  await updateDoc(doc(db, COLLECTION_NAME, id), normalized);
}

export async function deletePathRoute(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}
