<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- BEPB data lives in src/data/bepb.json, extracted from the uploaded "Matriz Aberta" workbook (Matriz Consolidada 2024/2025 + mat_eletricidade_pb_expandida); charts only read/filter/sum it, never rebuild the balance (per the implementation guide).
