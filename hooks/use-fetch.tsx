"use client";

import { useState } from "react";
import { toast } from "sonner";


export function useFetch<T, Args extends unknown[]>(
    cb: (...args:Args) => Promise<T>,
) {
    const [data, setData] = useState<T | undefined>(undefined);
    const [loading, setloading] = useState<boolean | null>(null);
    const [error, setError] = useState<Error | null>(null);


      const fn = async (...args: Args) => {
        setloading(true);
        setError(null);

        try{
            const response = await cb(...args);
            setData(response);
            setError(null);
            return response;
        } catch(err){
        const e = err as Error;
        setError(e);
        toast.error(e.message);
      } finally {
        setloading(false);
      }
};

    return {data, loading, error, fn, setData};
}
