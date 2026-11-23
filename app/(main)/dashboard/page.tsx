import { checkUser } from "@/actions/check-user";
import { prisma } from "@/lib/prisma";
import { getWorkspaceScope } from "@/lib/workspace-scope";
import { withLastActivity, workspaceCardSelect } from "@/lib/workspace-status";
import { redirect } from "next/navigation";

const RECENT_COUNT = 4;

const DashboardPage = async () => {
 const user = await checkUser();
if (!user) redirect("/sign-in");

  const {orgName, where} = await getWorkspaceScope(user.id);
  const workspaces = await prisma.workspace.findMany({
    where,
    select : workspaceCardSelect,
    
  });

  const recent = workspaces
  .map(withLastActivity)
  .sort((a,b)=>b.lastActivity.getTime() - a.lastActivity.getTime())
  .slice(0, RECENT_COUNT);



  return (
    <div>
      DashboardPage
    </div>
  );
};

export default DashboardPage;
