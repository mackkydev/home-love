import Icon from "./Icon";

export default function EmptyState({icon="package",title,description,action,onAction}:{icon?:string;title:string;description?:string;action?:string;onAction?:()=>void}) {
  return <div className="empty-state"><span className="empty-state-icon"><Icon name={icon} size={30}/></span><strong>{title}</strong>{description&&<p>{description}</p>}{action&&onAction&&<button type="button" className="primary-button" onClick={onAction}><Icon name="plus" size={17}/>{action}</button>}</div>;
}
