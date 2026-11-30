"use client";

import { updateWorkspace } from "@/actions/workspace";
import { useFetch } from "@/hooks/use-fetch";
import { NavigationMenu } from "radix-ui";
import { useState } from "react";

const EditableWorkspaceName = ({
    workspaceId,
    initialName
} : {
    workspaceId: string;
    initialName: string;
})=>{

    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(initialName);

    const {fn: updateWorkspaceFn, loading} = useFetch(updateWorkspace);

    const commit = async() => {
        setEditing(false);
        const trimmed =name.trim();
        //Nothing to save - revert rather than firing a no-op mutation.
        if(!trimmed || trimmed === initialName){
            setName(initialName);
            return;
        }
        await updateWorkspaceFn(workspaceId, trimmed);
    };

    if(editing){
      return <input 
        value={name}
        onChange={(e)=> setName(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) =>{ 
            if (e.key === "Enter") commit();
            if(e.key  === "Escape"){
                setName(initialName);
                setEditing(false)
            }
        }}
        autoFocus
        className="round-md border border-input bg-transparent px-1.5 py-0.5 text-sm font-medium outline-none focus:border-ring "
        />;


    }
    return (
        <button onClick={()=>setEditing(true)}
        disabled={!!loading}
        className="rounded-md px-1.5 py-0.5 text-sm font-medium transition-colors hover:bg-accent">
            {name}
        </button>
    );
};

export default EditableWorkspaceName;