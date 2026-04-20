import { FrontLayout } from "@/components/FrontLayout";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";

export default function About() {
  const { data: content, isLoading: loadingContent } = trpc.about.getContent.useQuery();
  const { data: members = [], isLoading: loadingMembers } = trpc.about.getMembers.useQuery();

  return (
    <FrontLayout>
      {/* Page Header */}
      <div className="bg-gradient-to-br from-primary/10 via-accent/30 to-secondary/20 py-12">
        <div className="container text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">關於協會</h1>
          <div className="w-16 h-1 bg-primary rounded-full mx-auto" />
        </div>
      </div>

      {/* About Content */}
      <section className="py-12 bg-white">
        <div className="container max-w-4xl mx-auto">
          {loadingContent ? (
            <div className="space-y-4">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : content?.content ? (
            <div
              className="prose prose-lg max-w-none text-foreground leading-relaxed
                [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-primary [&_h1]:mb-4
                [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-primary [&_h2]:mb-3
                [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mb-2
                [&_p]:mb-4 [&_p]:leading-relaxed
                [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                [&_li]:mb-1
                [&_img]:rounded-lg [&_img]:max-w-full [&_img]:my-4
                [&_a]:text-primary [&_a]:underline [&_a]:hover:opacity-80
                [&_strong]:font-bold [&_em]:italic
                [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: content.content }}
            />
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-40" />
              <p>協會簡介內容尚未設定</p>
            </div>
          )}
        </div>
      </section>

      {/* Board Members */}
      {(members.length > 0 || loadingMembers) && (
        <section className="py-12 bg-secondary/20">
          <div className="container">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-foreground mb-2">理監事介紹</h2>
              <div className="w-12 h-1 bg-primary rounded-full mx-auto" />
            </div>

            {loadingMembers ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="text-center">
                    <Skeleton className="w-24 h-24 rounded-full mx-auto mb-3" />
                    <Skeleton className="h-4 w-16 mx-auto mb-1" />
                    <Skeleton className="h-3 w-12 mx-auto" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {members.map(member => (
                  <div
                    key={member.id}
                    className="bg-white rounded-xl p-5 text-center shadow-sm hover:shadow-md transition-shadow"
                  >
                    {member.photoUrl ? (
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="w-20 h-20 rounded-full object-cover mx-auto mb-3 border-2 border-primary/20"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                        <Users className="w-8 h-8 text-primary/50" />
                      </div>
                    )}
                    <div className="text-xs text-primary font-medium mb-1 bg-primary/10 rounded-full px-2 py-0.5 inline-block">
                      {member.title}
                    </div>
                    <div className="font-semibold text-foreground mt-1">{member.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </FrontLayout>
  );
}
